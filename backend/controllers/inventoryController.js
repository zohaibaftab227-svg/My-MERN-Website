const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { paginate, isValidId } = require('../utils/helpers');
const inventory = require('../services/inventoryService');
const forecast = require('../services/forecastService');

exports.overview = asyncHandler(async (req, res) => {
  const products = await Product.find().populate('category', 'name').populate('warehouse', 'name').populate('supplier', 'name').sort({ name: 1 });
  res.json(products.map((p) => ({ ...p.toObject(), status: inventory.stockStatus(p) })));
});

exports.logs = asyncHandler(async (req, res) => {
  const { product, type, from, to } = req.query;
  const q = {};
  if (product) {
    if (!isValidId(product)) throw httpError(400, 'Invalid product');
    q.product = product;
  }
  if (type) q.type = type;
  if (from || to) {
    q.createdAt = {};
    if (from) q.createdAt.$gte = new Date(from);
    if (to) q.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
  }
  const { page, limit, skip } = paginate(req.query, 25, 200);
  const [logs, total] = await Promise.all([
    InventoryLog.find(q).populate('product', 'name sku').populate('user', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    InventoryLog.countDocuments(q),
  ]);
  res.json({ logs, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

// Manual stock adjustment (positive = in, negative = out)
exports.adjust = asyncHandler(async (req, res) => {
  const { product, reason } = req.body;
  const quantity = Number(req.body.quantity);
  if (!isValidId(product)) throw httpError(400, 'A valid product is required');
  if (!Number.isInteger(quantity) || quantity === 0) throw httpError(400, 'Quantity must be a non-zero whole number');
  if (!reason) throw httpError(400, 'A reason is required for stock adjustments');
  const updated = await inventory.changeStock({ productId: product, delta: quantity, reason, user: req.user._id, type: 'adjustment' });
  res.json({ ...updated.toObject(), status: inventory.stockStatus(updated) });
});

exports.lowStock = asyncHandler(async (req, res) => {
  const products = await Product.find({ isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).sort({ stock: 1 });
  res.json(products.map((p) => ({ product: p, stock: p.stock, threshold: p.lowStockThreshold, suggestedReorderQty: inventory.suggestedReorder(p) })));
});

exports.expiring = asyncHandler(async (req, res) => {
  const days = Math.max(parseInt(req.query.days, 10) || 30, 1);
  const limit = new Date(Date.now() + days * 24 * 3600 * 1000);
  res.json(await Product.find({ expiryDate: { $ne: null, $lte: limit }, stock: { $gt: 0 } }).sort({ expiryDate: 1 }));
});

exports.movementReport = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.from || req.query.to) {
    match.createdAt = {};
    if (req.query.from) match.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) match.createdAt.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
  }
  const rows = await InventoryLog.aggregate([
    { $match: match },
    { $group: { _id: '$product', totalIn: { $sum: { $cond: [{ $gt: ['$quantity', 0] }, '$quantity', 0] } }, totalOut: { $sum: { $cond: [{ $lt: ['$quantity', 0] }, { $abs: '$quantity' }, 0] } } } },
    { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'p' } },
    { $unwind: '$p' },
    { $project: { _id: 0, product: { _id: '$p._id', name: '$p.name', sku: '$p.sku', stock: '$p.stock' }, totalIn: 1, totalOut: 1 } },
    { $sort: { totalOut: -1 } },
  ]);
  res.json(rows);
});

exports.predictions = asyncHandler(async (req, res) => res.json(await forecast.predictions()));
