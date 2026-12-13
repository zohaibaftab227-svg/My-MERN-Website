const Warehouse = require('../models/Warehouse');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { pick } = require('../utils/helpers');

const FIELDS = ['name', 'location', 'capacity'];

exports.list = asyncHandler(async (req, res) => {
  const warehouses = await Warehouse.find().sort({ name: 1 });
  const usage = await Product.aggregate([{ $match: { warehouse: { $ne: null } } }, { $group: { _id: '$warehouse', units: { $sum: '$stock' }, products: { $sum: 1 } } }]);
  const map = new Map(usage.map((u) => [String(u._id), u]));
  res.json(warehouses.map((w) => ({ ...w.toObject(), units: map.get(String(w._id))?.units || 0, products: map.get(String(w._id))?.products || 0 })));
});

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.name) throw httpError(400, 'Warehouse name is required');
  res.status(201).json(await Warehouse.create(data));
});

exports.update = asyncHandler(async (req, res) => {
  const w = await Warehouse.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), { new: true, runValidators: true });
  if (!w) throw httpError(404, 'Warehouse not found');
  res.json(w);
});

exports.remove = asyncHandler(async (req, res) => {
  if (await Product.exists({ warehouse: req.params.id })) throw httpError(400, 'Warehouse still has products assigned');
  const w = await Warehouse.findByIdAndDelete(req.params.id);
  if (!w) throw httpError(404, 'Warehouse not found');
  res.json({ message: 'Warehouse deleted' });
});
