const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { toPosInt } = require('../utils/helpers');

const load = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({ path: 'items.product', populate: { path: 'seller', select: 'sellerProfile.storeName name' } });
  const items = (cart?.items || []).filter((i) => i.product && i.product.isActive);
  return { items: items.map((i) => ({ product: i.product, quantity: i.quantity })) };
};

exports.get = asyncHandler(async (req, res) => res.json(await load(req.user._id)));

exports.add = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const quantity = req.body.quantity === undefined ? 1 : toPosInt(req.body.quantity);
  if (!productId || Number.isNaN(quantity)) throw httpError(400, 'productId and a positive quantity are required');
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw httpError(404, 'Product not found');
  const cart = (await Cart.findOne({ user: req.user._id })) || new Cart({ user: req.user._id, items: [] });
  const existing = cart.items.find((i) => String(i.product) === String(productId));
  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > product.stock) throw httpError(400, `Only ${product.stock} unit(s) of ${product.name} in stock`);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  res.json(await load(req.user._id));
});

exports.update = asyncHandler(async (req, res) => {
  const quantity = toPosInt(req.body.quantity);
  if (Number.isNaN(quantity)) throw httpError(400, 'Quantity must be a positive whole number');
  const product = await Product.findById(req.params.productId);
  if (!product) throw httpError(404, 'Product not found');
  if (quantity > product.stock) throw httpError(400, `Only ${product.stock} unit(s) in stock`);
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find((i) => String(i.product) === req.params.productId);
  if (!item) throw httpError(404, 'Item not in cart');
  item.quantity = quantity;
  await cart.save();
  res.json(await load(req.user._id));
});

exports.removeItem = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $pull: { items: { product: req.params.productId } } });
  res.json(await load(req.user._id));
});

exports.clear = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json({ items: [] });
});
