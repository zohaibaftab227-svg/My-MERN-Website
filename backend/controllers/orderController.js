const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { round2, paginate, toPosInt, money } = require('../utils/helpers');
const { generateInvoiceNumber } = require('../utils/invoice');
const { generateTrackingId } = require('../utils/tracking');
const { FREE_SHIPPING_OVER, SHIPPING_FEE } = require('../utils/constants');
const { STAFF, ADMIN_ONLY } = require('../utils/roles');
const inventory = require('../services/inventoryService');
const wallet = require('../services/walletService');
const { notifyUser, notifyRoles } = require('../services/notificationService');
const { computeDiscount } = require('./couponController');

// Allowed forward status flow
const NEXT = { pending: ['confirmed'], confirmed: ['processing'], processing: ['shipped'], shipped: ['delivered'] };
const SELLER_POPULATE = { path: 'seller', select: 'sellerProfile.storeName name' };

const isStaff = (u) => STAFF.includes(u.role);
const idStr = (v) => String((v && v._id) || v || '');
const canView = (order, user) => isStaff(user) || idStr(order.user) === String(user._id) || (user.role === 'seller' && idStr(order.seller) === String(user._id));
const label = (order) => order.trackingId || `#${String(order._id).slice(-6).toUpperCase()}`;

const pushStatus = (order, status) => {
  order.status = status;
  order.statusHistory.push({ status, date: new Date() });
};

// Give stock back exactly once (guarded by the stockRestored flag, atomic)
const restoreStock = async (order, reason, userId) => {
  const claimed = await Order.findOneAndUpdate({ _id: order._id, stockRestored: false }, { $set: { stockRestored: true } }, { new: true });
  if (!claimed) return;
  for (const item of order.items) {
    const updated = await inventory.incrementStock(item.product, item.quantity, true);
    if (updated) {
      await inventory.logMovement({ product: item.product, type: 'in', quantity: item.quantity, balanceAfter: updated.stock, reason, reference: order._id, user: userId });
    }
  }
  order.stockRestored = true;
};

// Create the order document with a unique ApnaMart tracking ID (retries on the rare collision)
const createWithTracking = async (data) => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Order.create({ ...data, trackingId: generateTrackingId() });
    } catch (err) {
      if (!(err.code === 11000 && /trackingId/.test(err.message))) throw err;
    }
  }
  throw httpError(500, 'Could not generate a tracking ID, please try again');
};

// ---------- Place order (split into one order per seller) ----------
const placeOrder = async (req, res, guestCheckout = false) => {
  const user = req.user || null;
  const { shippingAddress, paymentMethod = 'cod', couponCode } = req.body;
  if (!['card', 'cod'].includes(paymentMethod)) throw httpError(400, 'Invalid payment method');
  const sa = shippingAddress || {};
  if (!sa.fullName || !sa.phone || !sa.address || !sa.city) throw httpError(400, 'Complete shipping address (name, phone, address, city) is required');
  if (sa.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(sa.email))) throw httpError(400, 'Enter a valid email address');

  // items from body, otherwise from the server-side cart
  let requested = Array.isArray(req.body.items) && req.body.items.length ? req.body.items : null;
  let usedCart = false;
  if (guestCheckout && !requested) throw httpError(400, 'Your cart is empty');
  if (!requested && user) {
    const cart = await Cart.findOne({ user: user._id });
    requested = (cart?.items || []).map((i) => ({ product: i.product, quantity: i.quantity }));
    usedCart = true;
  }
  if (!requested.length) throw httpError(400, 'Your cart is empty');
  if (requested.length > 50) throw httpError(400, 'A checkout can contain at most 50 different products');

  // merge duplicates and validate quantities
  const merged = new Map();
  for (const r of requested) {
    if (!r || typeof r !== 'object') throw httpError(400, 'Each order item must include a product and quantity');
    const qty = toPosInt(r.quantity);
    const pid = String(r.product && r.product._id ? r.product._id : r.product);
    if (Number.isNaN(qty)) throw httpError(400, 'Quantities must be positive whole numbers');
    merged.set(pid, (merged.get(pid) || 0) + qty);
  }

  // load products (server-side prices only)
  const lines = [];
  for (const [pid, qty] of merged) {
    const p = await Product.findById(pid).catch(() => null);
    if (!p || !p.isActive) throw httpError(400, 'One of the products is no longer available');
    if (user && p.seller && String(p.seller) === String(user._id)) throw httpError(400, `You cannot buy your own product (${p.name})`);
    if (p.stock < qty) throw httpError(400, `Only ${p.stock} unit(s) of ${p.name} left in stock`);
    lines.push({ product: p, quantity: qty });
  }
  const itemsPrice = round2(lines.reduce((s, l) => s + l.product.price * l.quantity, 0));

  // coupon is validated before touching stock
  let discount = 0;
  let coupon = null;
  if (couponCode) {
    const r = await computeDiscount(couponCode, itemsPrice);
    discount = r.discountAmount;
    coupon = r.coupon;
  }

  // atomic decrement with rollback if any line fails (prevents overselling)
  const done = [];
  const rollbackStock = async () => {
    for (const d of done) await inventory.incrementStock(d.product._id, d.quantity, true);
  };
  const updatedProducts = [];
  try {
    for (const l of lines) {
      const updated = await inventory.decrementStock(l.product._id, l.quantity);
      if (!updated) throw httpError(400, `Sorry, ${l.product.name} just ran out of stock or has insufficient quantity`);
      done.push(l);
      updatedProducts.push(updated);
    }
    if (coupon) {
      const q = { _id: coupon._id, isActive: true, ...(coupon.usageLimit ? { $expr: { $lt: ['$usedCount', '$usageLimit'] } } : {}) };
      const bumped = await Coupon.findOneAndUpdate(q, { $inc: { usedCount: 1 } });
      if (!bumped) throw httpError(400, 'This coupon is no longer available');
    }
  } catch (err) {
    await rollbackStock();
    throw err;
  }

  // group lines by seller -> one order (and one tracking ID) per seller
  const groups = new Map();
  lines.forEach((line, i) => {
    const key = String(line.product.seller || 'platform');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ line, updated: updatedProducts[i] });
  });

  const orderGroup = crypto.randomBytes(6).toString('hex');
  const guestAccessToken = guestCheckout ? crypto.randomBytes(32).toString('hex') : undefined;
  const guestAccessTokenHash = guestAccessToken ? crypto.createHash('sha256').update(guestAccessToken).digest('hex') : undefined;
  const created = [];
  const groupRefs = []; // [{ order, entries }]
  let allocated = 0;
  let n = 0;
  try {
    for (const [key, entries] of groups) {
      n += 1;
      const sub = round2(entries.reduce((s, e) => s + e.line.product.price * e.line.quantity, 0));
      // coupon discount is shared between the seller orders in proportion to their value
      const disc = n === groups.size ? round2(discount - allocated) : round2((discount * sub) / itemsPrice);
      allocated = round2(allocated + disc);
      const afterDiscount = round2(sub - disc);
      const shippingPrice = afterDiscount >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
      const order = await createWithTracking({
        ...(user ? { user: user._id } : {}),
        ...(guestAccessTokenHash ? { guestAccessTokenHash } : {}),
        seller: key === 'platform' ? undefined : key,
        orderGroup,
        items: entries.map(({ line }) => ({ product: line.product._id, name: line.product.name, image: line.product.images?.[0], price: line.product.price, costPrice: line.product.costPrice || 0, quantity: line.quantity })),
        shippingAddress: sa,
        paymentMethod,
        paymentStatus: 'pending',
        itemsPrice: sub,
        discount: disc,
        shippingPrice,
        totalPrice: round2(afterDiscount + shippingPrice),
        couponCode: coupon ? coupon.code : undefined,
        status: 'pending',
        statusHistory: [{ status: 'pending', date: new Date() }],
      });
      created.push(order);
      groupRefs.push({ order, entries });
    }
  } catch (err) {
    await Order.deleteMany({ _id: { $in: created.map((o) => o._id) } });
    await rollbackStock();
    if (coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
    throw err;
  }

  // audit trail, payments, alerts
  for (const { order, entries } of groupRefs) {
    for (const { line, updated } of entries) {
      await inventory.logMovement({ product: line.product._id, type: 'out', quantity: -line.quantity, balanceAfter: updated.stock, reason: 'order', reference: order._id, user: user?._id });
      await inventory.checkLowStock(updated);
    }
    if (paymentMethod === 'card') {
      await Payment.create({ order: order._id, ...(user ? { user: user._id } : {}), seller: order.seller, amount: order.totalPrice, method: 'card', status: 'pending' });
    }
    if (order.seller) {
      await notifyUser(order.seller, { title: 'New order received', message: `Order ${order.trackingId} from ${sa.fullName} - ${money(order.totalPrice)}.`, type: 'order', link: '/seller/orders' });
    }
  }
  if (usedCart) await Cart.updateOne({ user: user._id }, { $set: { items: [] } });

  const totalPrice = round2(created.reduce((s, o) => s + o.totalPrice, 0));
  if (user) {
    await notifyUser(user._id, {
      title: 'Order placed',
      message: `Your order was placed. Tracking ID${created.length > 1 ? 's' : ''}: ${created.map((o) => o.trackingId).join(', ')}. Total ${money(totalPrice)}.`,
      type: 'order',
      link: `/orders/${created[0]._id}`,
    });
  }
  await notifyRoles(['admin', 'superadmin'], { title: 'New order received', message: `${created.length} order(s) from ${user?.name || `guest ${sa.fullName}`} - ${money(totalPrice)}.`, type: 'order', link: '/admin/orders' });

  // `order` (first order) is kept for simple clients; use `orders` + `groupId` for the full picture
  const responseOrders = created.map((order) => {
    const data = order.toObject();
    delete data.guestAccessTokenHash;
    return data;
  });
  res.status(201).json({ groupId: orderGroup, orders: responseOrders, order: responseOrders[0], totalPrice, ...(guestAccessToken ? { guestAccessToken } : {}) });
};

exports.create = asyncHandler((req, res) => placeOrder(req, res));
exports.createGuest = asyncHandler((req, res) => placeOrder(req, res, true));

// ---------- Read ----------
exports.myOrders = asyncHandler(async (req, res) => res.json(await Order.find({ user: req.user._id }).populate(SELLER_POPULATE).sort({ createdAt: -1 })));

exports.list = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const [orders, total] = await Promise.all([
    Order.find(q).populate('user', 'name email').populate(SELLER_POPULATE).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(q),
  ]);
  res.json({ orders, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

exports.getOne = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').populate(SELLER_POPULATE);
  if (!order) throw httpError(404, 'Order not found');
  if (!canView(order, req.user)) throw httpError(403, 'You cannot view this order');
  res.json(order);
});

exports.invoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').populate(SELLER_POPULATE);
  if (!order) throw httpError(404, 'Order not found');
  if (!canView(order, req.user)) throw httpError(403, 'You cannot view this order');
  if (!order.invoiceNumber) {
    order.invoiceNumber = await generateInvoiceNumber();
    await order.save();
  }
  res.json({ invoiceNumber: order.invoiceNumber, order, issuedAt: order.updatedAt });
});

// ---------- Status updates (shared by admin and seller routes) ----------
const cancelCore = async (order, actor, reason = 'order_cancelled') => {
  const wasPaid = order.paymentStatus === 'paid';
  pushStatus(order, 'cancelled');
  if (wasPaid) {
    order.paymentStatus = 'refunded';
    await Payment.updateMany({ order: order._id, status: 'paid' }, { status: 'refunded' });
  }
  await restoreStock(order, reason, actor._id);
  await order.save();
  await wallet.reverseSeller(order, 'Cancelled');
  if (order.user) await notifyUser(order.user._id || order.user, { title: 'Order cancelled', message: `Order ${label(order)} was cancelled${wasPaid ? ' and your payment will be refunded' : ''}.`, type: 'order', link: `/orders/${order._id}` });
  if (order.seller && String(actor._id) !== String(order.seller)) {
    await notifyUser(order.seller, { title: 'Order cancelled', message: `Order ${label(order)} was cancelled.`, type: 'order', link: '/seller/orders' });
  }
};

// Forward status change with all business rules; used by admins and by the order's seller
const transition = async (order, status, { trackingNumber, courier } = {}) => {
  if (!Order.STATUSES.includes(status)) throw httpError(400, 'Invalid status');
  if (!(NEXT[order.status] || []).includes(status)) throw httpError(400, `Cannot move an order from ${order.status} to ${status}`);
  if (order.paymentMethod === 'card' && order.paymentStatus !== 'paid') throw httpError(400, 'Card payment has not been received for this order yet');
  if (status === 'shipped' && !trackingNumber && !order.trackingNumber) {
    // courier number is optional, the ApnaMart tracking ID always works
  }
  pushStatus(order, status);
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (courier) order.courier = courier;
  if (status === 'confirmed' && !order.invoiceNumber) order.invoiceNumber = await generateInvoiceNumber();
  const codCollected = status === 'delivered' && order.paymentMethod === 'cod';
  if (codCollected) order.paymentStatus = 'paid'; // cash collected on delivery
  await order.save();
  if (codCollected) await wallet.creditSeller(order);
  if (order.user) await notifyUser(order.user, { title: `Order ${status}`, message: `Your order ${label(order)} is now ${status}.`, type: 'order', link: `/orders/${order._id}` });
  return order;
};

const refundCore = async (order, actor, reason) => {
  if (['cancelled', 'refunded'].includes(order.status)) throw httpError(400, `Order is already ${order.status}`);
  if (order.paymentStatus !== 'paid') throw httpError(400, 'Only paid orders can be refunded');
  const wasDelivered = order.status === 'delivered';
  pushStatus(order, 'refunded');
  order.paymentStatus = 'refunded';
  order.refundReason = reason;
  await Payment.updateMany({ order: order._id, status: 'paid' }, { status: 'refunded' });
  if (!wasDelivered) await restoreStock(order, 'order_refunded', actor._id); // delivered goods are not automatically back in stock
  await order.save();
  await wallet.reverseSeller(order, 'Refund');
  if (order.user) await notifyUser(order.user, { title: 'Refund issued', message: `Order ${label(order)} was refunded (${money(order.totalPrice)}).`, type: 'order', link: `/orders/${order._id}` });
  return order;
};

exports.cancelCore = cancelCore;
exports.transition = transition;
exports.refundCore = refundCore;
exports.canView = canView;

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, courier } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');
  if (!Order.STATUSES.includes(status)) throw httpError(400, 'Invalid status');
  if (status === 'cancelled') {
    if (!['pending', 'confirmed', 'processing'].includes(order.status)) throw httpError(400, `A ${order.status} order cannot be cancelled`);
    await cancelCore(order, req.user);
    return res.json(order);
  }
  if (status === 'refunded') throw httpError(400, 'Use the refund endpoint to refund an order');
  res.json(await transition(order, status, { trackingNumber, courier }));
});

exports.cancel = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');
  const admin = ADMIN_ONLY.includes(req.user.role);
  if (!admin && String(order.user) !== String(req.user._id)) throw httpError(403, 'You cannot cancel this order');
  const allowed = admin ? ['pending', 'confirmed', 'processing'] : ['pending', 'confirmed'];
  if (!allowed.includes(order.status)) throw httpError(400, `A ${order.status} order can no longer be cancelled`);
  await cancelCore(order, req.user);
  res.json(order);
});

exports.refund = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');
  res.json(await refundCore(order, req.user, req.body.reason));
});
