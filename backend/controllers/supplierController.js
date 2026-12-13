const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { pick, round2 } = require('../utils/helpers');

const FIELDS = ['name', 'contactPerson', 'email', 'phone', 'address', 'company', 'isActive'];

exports.list = asyncHandler(async (req, res) => res.json(await Supplier.find().select('-payments').sort({ name: 1 })));

exports.getOne = asyncHandler(async (req, res) => {
  const s = await Supplier.findById(req.params.id);
  if (!s) throw httpError(404, 'Supplier not found');
  res.json(s);
});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.name) throw httpError(400, 'Supplier name is required');
  res.status(201).json(await Supplier.create(data));
});

exports.update = asyncHandler(async (req, res) => {
  const s = await Supplier.findById(req.params.id);
  if (!s) throw httpError(404, 'Supplier not found');
  Object.assign(s, pick(req.body, FIELDS));
  await s.save();
  res.json(s);
});

exports.remove = asyncHandler(async (req, res) => {
  if (await PurchaseOrder.exists({ supplier: req.params.id })) throw httpError(400, 'Supplier has purchase orders; deactivate instead of deleting');
  const s = await Supplier.findByIdAndDelete(req.params.id);
  if (!s) throw httpError(404, 'Supplier not found');
  res.json({ message: 'Supplier deleted' });
});

// Purchase history + payment records (+ totals)
exports.history = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw httpError(404, 'Supplier not found');
  const purchaseOrders = await PurchaseOrder.find({ supplier: supplier._id }).populate('items.product', 'name sku').sort({ createdAt: -1 });
  const totalPurchased = round2(purchaseOrders.filter((p) => p.status === 'received').reduce((s, p) => s + (p.totalCost || 0), 0));
  const totalPaid = round2(supplier.payments.reduce((s, p) => s + p.amount, 0));
  res.json({ supplier, purchaseOrders, payments: supplier.payments, totalPurchased, totalPaid, balanceDue: round2(totalPurchased - totalPaid) });
});

exports.addPayment = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!(amount > 0)) throw httpError(400, 'Payment amount must be greater than zero');
  const s = await Supplier.findById(req.params.id);
  if (!s) throw httpError(404, 'Supplier not found');
  s.payments.push({ amount, method: req.body.method || 'bank', note: req.body.note, purchaseOrder: req.body.purchaseOrder || undefined });
  await s.save();
  res.status(201).json(s.payments[s.payments.length - 1]);
});

// Supplier-wise stock report
exports.stockReport = asyncHandler(async (req, res) => {
  const rows = await Product.aggregate([
    { $match: { supplier: { $ne: null } } },
    { $group: { _id: '$supplier', totalProducts: { $sum: 1 }, totalUnits: { $sum: '$stock' }, totalValue: { $sum: { $multiply: ['$stock', { $ifNull: ['$costPrice', 0] }] } } } },
    { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } },
    { $unwind: '$supplier' },
    { $project: { _id: 0, supplier: { _id: '$supplier._id', name: '$supplier.name' }, totalProducts: 1, totalUnits: 1, totalValue: { $round: ['$totalValue', 2] } } },
    { $sort: { 'supplier.name': 1 } },
  ]);
  res.json(rows);
});
