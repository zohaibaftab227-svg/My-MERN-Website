const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

exports.get = asyncHandler(async (req, res) => {
  const w = await Wishlist.findOne({ user: req.user._id }).populate('products');
  res.json((w?.products || []).filter((p) => p && p.isActive));
});

exports.toggle = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw httpError(404, 'Product not found');
  const w = (await Wishlist.findOne({ user: req.user._id })) || new Wishlist({ user: req.user._id, products: [] });
  const idx = w.products.findIndex((p) => String(p) === productId);
  if (idx >= 0) w.products.splice(idx, 1);
  else w.products.push(productId);
  await w.save();
  res.json({ wishlisted: idx < 0 });
});
