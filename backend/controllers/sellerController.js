const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const InventoryLog = require('../models/InventoryLog');
const WalletTransaction = require('../models/WalletTransaction');
const PaymentMethod = require('../models/PaymentMethod');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { paginate, isValidId, round2, money, pick } = require('../utils/helpers');
const { MIN_PAYOUT } = require('../utils/constants');
const inventory = require('../services/inventoryService');
const forecast = require('../services/forecastService');
const orderCtl = require('./orderController');

const VALID = { status: { $nin: ['cancelled', 'refunded'] } };

const sellerProfileView = (user) => {
  const sellerProfile = user.sellerProfile?.toObject?.() || { ...(user.sellerProfile || {}) };
  delete sellerProfile.kycDocuments;
  delete sellerProfile.feePaymentReference;
  return { _id: user._id, name: user.name, email: user.email, phone: user.phone, sellerProfile, walletBalance: user.walletBalance };
};

// ---------- Store profile ----------
exports.getProfile = asyncHandler(async (req, res) => {
  res.json(sellerProfileView(req.user));
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const body = pick(req.body, ['storeName', 'description', 'phone', 'city', 'address', 'logo']);
  if (body.storeName !== undefined && String(body.storeName).trim().length < 3) throw httpError(400, 'Store name must be at least 3 characters');
  const u = req.user;
  u.sellerProfile = { ...(u.sellerProfile?.toObject?.() || u.sellerProfile || {}), ...body };
  if (req.body.name) u.name = req.body.name;
  await u.save();
  res.json(sellerProfileView(u));
});

// ---------- Dashboard ----------
exports.dashboard = asyncHandler(async (req, res) => {
  const seller = req.user._id;
  const since = new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1);
  const [rev, totalOrders, pendingOrders, totalProducts, lowStock, best, monthly, recent] = await Promise.all([
    Order.aggregate([{ $match: { seller, ...VALID } }, { $group: { _id: null, total: { $sum: '$totalPrice' }, earned: { $sum: '$sellerEarning' } } }]),
    Order.countDocuments({ seller }),
    Order.countDocuments({ seller, status: { $in: ['pending', 'confirmed', 'processing'] } }),
    Product.countDocuments({ seller }),
    Product.countDocuments({ seller, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }),
    Order.aggregate([
      { $match: { seller, ...VALID } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, sold: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { sold: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, product: '$_id', name: 1, sold: 1, revenue: 1 } },
    ]),
    Order.aggregate([
      { $match: { seller, ...VALID, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', revenue: 1, orders: 1 } },
    ]),
    Order.find({ seller }).populate('user', 'name').sort({ createdAt: -1 }).limit(6),
  ]);
  res.json({
    totalRevenue: round2(rev[0]?.total || 0),
    totalEarnings: round2(rev[0]?.earned || 0),
    totalOrders,
    pendingOrders,
    totalProducts,
    lowStock,
    walletBalance: round2(req.user.walletBalance || 0),
    bestSelling: best,
    monthlySales: monthly,
    recentOrders: recent,
  });
});

// ---------- Products / inventory (own listings only) ----------
const withStatus = (p) => ({ ...p.toObject(), status: inventory.stockStatus(p) });

exports.products = asyncHandler(async (req, res) => {
  const list = await Product.find({ seller: req.user._id }).populate('category', 'name').sort({ createdAt: -1 });
  res.json(list.map(withStatus));
});

const ownProduct = async (id, seller) => {
  if (!isValidId(id)) throw httpError(400, 'A valid product is required');
  const p = await Product.findOne({ _id: id, seller });
  if (!p) throw httpError(404, 'Product not found in your store');
  return p;
};

exports.adjustStock = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity === 0) throw httpError(400, 'Quantity must be a non-zero whole number');
  if (!req.body.reason) throw httpError(400, 'A reason is required for stock adjustments');
  const p = await ownProduct(req.body.product, req.user._id);
  const updated = await inventory.changeStock({ productId: p._id, delta: quantity, reason: req.body.reason, user: req.user._id, type: 'adjustment' });
  res.json(withStatus(updated));
});

exports.inventoryLogs = asyncHandler(async (req, res) => {
  const ids = await Product.find({ seller: req.user._id }).distinct('_id');
  const q = { product: { $in: ids } };
  if (req.query.product && isValidId(req.query.product) && ids.some((i) => String(i) === req.query.product)) q.product = req.query.product;
  if (req.query.type) q.type = req.query.type;
  const { page, limit, skip } = paginate(req.query, 25, 200);
  const [logs, total] = await Promise.all([
    InventoryLog.find(q).populate('product', 'name sku').populate('user', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    InventoryLog.countDocuments(q),
  ]);
  res.json({ logs, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

exports.lowStock = asyncHandler(async (req, res) => {
  const list = await Product.find({ seller: req.user._id, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).sort({ stock: 1 });
  res.json(list.map((p) => ({ product: p, stock: p.stock, threshold: p.lowStockThreshold, suggestedReorderQty: inventory.suggestedReorder(p) })));
});

exports.predictions = asyncHandler(async (req, res) => res.json(await forecast.predictions({ seller: req.user._id })));

// ---------- Orders (only this seller's) ----------
exports.orders = asyncHandler(async (req, res) => {
  const q = { seller: req.user._id };
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) q.trackingId = new RegExp(String(req.query.search).replace(/[^A-Za-z0-9-]/g, ''), 'i');
  const { page, limit, skip } = paginate(req.query, 15, 100);
  const [orders, total] = await Promise.all([
    Order.find(q).populate('user', 'name email phone').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(q),
  ]);
  res.json({ orders, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

const ownOrder = async (id, seller) => {
  if (!isValidId(id)) throw httpError(400, 'Invalid order id');
  const o = await Order.findOne({ _id: id, seller });
  if (!o) throw httpError(404, 'Order not found in your store');
  return o;
};

exports.orderStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, courier } = req.body;
  const order = await ownOrder(req.params.id, req.user._id);
  if (status === 'cancelled') return exports.cancelOrder(req, res);
  if (['refunded'].includes(status)) throw httpError(400, 'Refunds are handled by ApnaMart support');
  res.json(await orderCtl.transition(order, status, { trackingNumber, courier }));
});

// Sellers can cancel (e.g. out of stock) until the parcel is shipped
exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await ownOrder(req.params.id, req.user._id);
  if (!['pending', 'confirmed', 'processing'].includes(order.status)) throw httpError(400, `A ${order.status} order can no longer be cancelled`);
  await orderCtl.cancelCore(order, req.user, 'cancelled_by_seller');
  res.json(order);
});

// ---------- Wallet & payouts ----------
exports.wallet = asyncHandler(async (req, res) => {
  const seller = req.user._id;
  const [sums, txs, pendingCod, methods] = await Promise.all([
    WalletTransaction.aggregate([{ $match: { seller } }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
    WalletTransaction.find({ seller }).populate('order', 'trackingId').sort({ createdAt: -1 }).limit(100),
    Order.aggregate([{ $match: { seller, paymentMethod: 'cod', paymentStatus: 'pending', ...VALID } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    PaymentMethod.countDocuments({ owner: seller }),
  ]);
  const by = Object.fromEntries(sums.map((s) => [s._id, s.total]));
  res.json({
    balance: round2(req.user.walletBalance || 0),
    totalEarned: round2((by.sale || 0) + (by.refund || 0)),
    totalPaidOut: round2(Math.abs(by.payout || 0)),
    pendingCod: round2(pendingCod[0]?.total || 0),
    minPayout: MIN_PAYOUT,
    hasPayoutMethod: methods > 0,
    transactions: txs,
  });
});

// Withdraw to a saved JazzCash / Easypaisa / bank account (sandbox: the transfer is simulated)
exports.withdraw = asyncHandler(async (req, res) => {
  const amount = round2(Number(req.body.amount));
  if (!(amount > 0)) throw httpError(400, 'Withdrawal amount must be greater than zero');
  if (amount < MIN_PAYOUT) throw httpError(400, `Withdrawal must be at least ${money(MIN_PAYOUT)}`);
  if (!isValidId(req.body.methodId)) throw httpError(400, 'Choose a payout account');
  const method = await PaymentMethod.findOne({ _id: req.body.methodId, owner: req.user._id, kind: { $in: ['jazzcash', 'easypaisa', 'bank'] } });
  if (!method) throw httpError(400, 'Payout account not found');

  // atomic: only deducts when the balance really covers the amount
  const updated = await User.findOneAndUpdate({ _id: req.user._id, walletBalance: { $gte: amount } }, { $inc: { walletBalance: -amount } }, { new: true });
  if (!updated) throw httpError(400, 'Insufficient wallet balance');

  const num = method.accountNumber || '';
  const masked = method.kind === 'bank' ? `${num.slice(0, 4)} •••• ${num.slice(-4)}` : `${num.slice(0, 4)} ••• ••${num.slice(-2)}`;
  const tx = await WalletTransaction.create({
    seller: req.user._id,
    type: 'payout',
    amount: -amount,
    balanceAfter: updated.walletBalance,
    description: `Withdrawal to ${method.label}`,
    method: { kind: method.kind, label: method.label, accountTitle: method.accountTitle, masked },
    reference: `PAY${Date.now().toString().slice(-9)}${Math.floor(Math.random() * 90 + 10)}`,
    status: 'completed',
  });
  res.status(201).json({ transaction: tx, balance: updated.walletBalance });
});
