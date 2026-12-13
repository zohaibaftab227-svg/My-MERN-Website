const Review = require('../models/Review');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { ADMIN_ONLY } = require('../utils/roles');
const { assertId } = require('../utils/helpers');

// Recompute average rating / count on the product
const refreshRating = async (productId) => {
  const [agg] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: productId }, { ratings: agg ? Math.round(agg.avg * 10) / 10 : 0, numReviews: agg ? agg.n : 0 });
};

exports.forProduct = asyncHandler(async (req, res) => {
  res.json(await Review.find({ product: req.params.productId }).populate('user', 'name').sort({ createdAt: -1 }));
});

// One review per user per product: posting again updates it
exports.create = asyncHandler(async (req, res) => {
  const { product, comment } = req.body;
  const rating = Number(req.body.rating);
  assertId(product, 'product');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Rating must be a whole number from 1 to 5');
  const prod = await Product.findById(product);
  if (!prod) throw httpError(404, 'Product not found');
  const review = await Review.findOneAndUpdate({ product: prod._id, user: req.user._id }, { rating, comment }, { new: true, upsert: true, setDefaultsOnInsert: true });
  await refreshRating(prod._id);
  await review.populate('user', 'name');
  res.status(201).json(review);
});

exports.remove = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw httpError(404, 'Review not found');
  if (String(review.user) !== String(req.user._id) && !ADMIN_ONLY.includes(req.user.role)) throw httpError(403, 'You cannot delete this review');
  await review.deleteOne();
  await refreshRating(review.product);
  res.json({ message: 'Review deleted' });
});
