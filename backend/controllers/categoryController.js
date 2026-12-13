const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { isValidId } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => res.json(await Category.find().sort({ name: 1 })));

exports.create = asyncHandler(async (req, res) => {
  const { name, parent, description } = req.body;
  if (!name) throw httpError(400, 'Category name is required');
  if (parent && !isValidId(parent)) throw httpError(400, 'Invalid parent');
  res.status(201).json(await Category.create({ name, parent: parent || null, description }));
});

exports.update = asyncHandler(async (req, res) => {
  const { name, parent, description } = req.body;
  if (parent && String(parent) === req.params.id) throw httpError(400, 'A category cannot be its own parent');
  if (parent && !isValidId(parent)) throw httpError(400, 'Invalid parent');
  const cat = await Category.findById(req.params.id);
  if (!cat) throw httpError(404, 'Category not found');
  if (name !== undefined) cat.name = name;
  if (parent !== undefined) cat.parent = parent || null;
  if (description !== undefined) cat.description = description;
  await cat.save();
  res.json(cat);
});

exports.remove = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (await Category.exists({ parent: id })) throw httpError(400, 'Delete or move its subcategories first');
  if (await Product.exists({ category: id })) throw httpError(400, 'Category still has products');
  const cat = await Category.findByIdAndDelete(id);
  if (!cat) throw httpError(404, 'Category not found');
  res.json({ message: 'Category deleted' });
});
