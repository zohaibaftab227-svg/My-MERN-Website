const crypto = require('crypto');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const PaymentMethod = require('../models/PaymentMethod');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { assertId, money } = require('../utils/helpers');
const { generateInvoiceNumber } = require('../utils/invoice');
const { cardBrand } = require('../utils/tracking');
const wallet = require('../services/walletService');
const { notifyUser, notifyRoles } = require('../services/notificationService');

const label = (o) => o.trackingId || `#${String(o._id).slice(-6).toUpperCase()}`;

// All card orders of this checkout (orderGroup) that still wait for payment.
// Accepts { groupId } or { orderId }.
const loadPayable = async ({ groupId, orderId, guestAccessToken }, user) => {
  let orders;
  if (user && groupId) {
    orders = await Order.find({ orderGroup: String(groupId), user: user._id });
  } else if (!user && groupId) {
    if (!/^[a-f0-9]{12}$/i.test(String(groupId))) throw httpError(400, 'Invalid checkout group');
    if (!/^[a-f0-9]{64}$/i.test(String(guestAccessToken || ''))) throw httpError(401, 'Guest order access token is required');
    const tokenHash = crypto.createHash('sha256').update(guestAccessToken).digest('hex');
    orders = await Order.find({ orderGroup: String(groupId), guestAccessTokenHash: tokenHash });
  } else {
    assertId(orderId, 'orderId');
    const first = await Order.findById(orderId).select('+guestAccessTokenHash');
    if (user) {
      if (!first || String(first.user) !== String(user._id)) throw httpError(404, 'Order not found');
      orders = first.orderGroup ? await Order.find({ orderGroup: first.orderGroup, user: user._id }) : [first];
    } else {
      if (!/^[a-f0-9]{64}$/i.test(String(guestAccessToken || ''))) throw httpError(401, 'Guest order access token is required');
      const tokenHash = crypto.createHash('sha256').update(guestAccessToken).digest('hex');
      if (!first || first.guestAccessTokenHash !== tokenHash) throw httpError(404, 'Order not found');
      orders = first.orderGroup
        ? await Order.find({ orderGroup: first.orderGroup, guestAccessTokenHash: tokenHash })
        : [first];
    }
  }
  if (!orders.length) throw httpError(404, 'Order not found');
  const payable = orders.filter((o) => o.paymentMethod === 'card' && o.paymentStatus !== 'paid' && !['cancelled', 'refunded'].includes(o.status));
  if (!payable.length) throw httpError(400, 'Nothing left to pay for this order');
  return payable;
};

const findOrCreatePayment = async (order, user) => {
  let payment = await Payment.findOne({ order: order._id, status: { $in: ['pending', 'failed'] } }).sort({ createdAt: -1 });
  if (!payment) payment = await Payment.create({ order: order._id, ...(user ? { user: user._id } : {}), seller: order.seller, amount: order.totalPrice, method: 'card', status: 'pending' });
  return payment;
};

// Sandbox: create a payment intent for the whole checkout
exports.createIntent = asyncHandler(async (req, res) => {
  const orders = await loadPayable(req.body, req.user);
  const clientSecret = `pi_${crypto.randomBytes(12).toString('hex')}_secret`;
  const ids = [];
  for (const o of orders) {
    const p = await findOrCreatePayment(o, req.user);
    p.clientSecret = clientSecret;
    p.status = 'pending';
    await p.save();
    ids.push(p._id);
  }
  res.json({ paymentId: ids[0], paymentIds: ids, clientSecret, amount: orders.reduce((s, o) => s + o.totalPrice, 0) });
});

// Verification happens on the backend. Money for each seller order is credited to that seller's wallet.
exports.verify = asyncHandler(async (req, res) => {
  await processPayment(req, res, req.user);
});

exports.verifyGuest = asyncHandler(async (req, res) => {
  await processPayment(req, res, null);
});

const processPayment = async (req, res, user) => {
  const { cardNumber, paymentMethodId, simulate = 'success', saveCard, cardHolder, expiry } = req.body;
  if (!['success', 'fail'].includes(simulate)) throw httpError(400, 'Invalid sandbox payment result');
  const orders = await loadPayable(req.body, user);
  if (!user && (paymentMethodId || saveCard)) throw httpError(400, 'Guest checkout does not support saved cards');

  // card used: a saved card, or a new one typed in checkout
  let last4;
  let brand;
  if (paymentMethodId) {
    assertId(paymentMethodId, 'paymentMethodId');
    const pm = await PaymentMethod.findOne({ _id: paymentMethodId, owner: user._id, kind: 'card' });
    if (!pm) throw httpError(400, 'Saved card not found');
    last4 = pm.last4;
    brand = pm.brand;
  } else {
    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) throw httpError(400, 'Enter a valid card number');
    last4 = digits.slice(-4);
    brand = cardBrand(digits);
    if (saveCard && simulate !== 'fail') {
      const exists = await PaymentMethod.findOne({ owner: user._id, kind: 'card', last4, expiry });
      if (!exists) {
        const count = await PaymentMethod.countDocuments({ owner: user._id, kind: 'card' });
        await PaymentMethod.create({ owner: user._id, kind: 'card', label: `${brand} ending ${last4}`, accountTitle: cardHolder, brand, last4, expiry, isDefault: count === 0 });
      }
    }
  }

  if (simulate === 'fail') {
    for (const o of orders) {
      const p = await findOrCreatePayment(o, user);
      p.status = 'failed';
      p.cardLast4 = last4;
      p.cardBrand = brand;
      await p.save();
      o.paymentStatus = 'failed';
      await o.save();
    }
    if (user) await notifyUser(user._id, { title: 'Payment failed', message: 'Your card payment was declined. You can try again from your orders page.', type: 'payment', link: `/orders/${orders[0]._id}` });
    throw httpError(402, 'Payment was declined. Please try again.');
  }

  const total = orders.reduce((s, o) => s + o.totalPrice, 0);
  const payments = [];
  for (const o of orders) {
    const payment = await findOrCreatePayment(o, user);
    payment.status = 'paid';
    payment.transactionId = `txn_${crypto.randomBytes(8).toString('hex')}`;
    payment.cardLast4 = last4;
    payment.cardBrand = brand;
    await payment.save();
    payments.push(payment);

    o.paymentStatus = 'paid';
    if (o.status === 'pending') {
      o.status = 'confirmed';
      o.statusHistory.push({ status: 'confirmed', date: new Date() });
    }
    if (!o.invoiceNumber) o.invoiceNumber = await generateInvoiceNumber();
    await o.save();
    await wallet.creditSeller(o); // customer's card payment lands in the seller's ApnaMart wallet
    if (o.seller) await notifyUser(o.seller, { title: 'Order paid', message: `Order ${label(o)} is paid and confirmed. Please prepare it for shipping.`, type: 'order', link: '/seller/orders' });
  }

  if (user) await notifyUser(user._id, { title: 'Payment confirmed', message: `We received ${money(total)} for ${orders.length > 1 ? `${orders.length} orders` : `order ${label(orders[0])}`}. Your order is confirmed.`, type: 'payment', link: `/orders/${orders[0]._id}` });
  await notifyRoles(['admin', 'superadmin'], { title: 'Payment received', message: `${money(total)} paid by ${user?.name || 'a guest customer'}.`, type: 'payment', link: '/admin/payments' });
  res.json({ orders, order: orders[0], payments: payments.map((p) => ({ _id: p._id, status: p.status, transactionId: p.transactionId })) });
};

exports.list = asyncHandler(async (req, res) => {
  res.json(await Payment.find().populate('user', 'name email').populate('seller', 'sellerProfile.storeName name').populate('order', 'totalPrice status invoiceNumber trackingId').sort({ createdAt: -1 }).limit(500));
});
