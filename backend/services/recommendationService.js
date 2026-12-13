const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');

const activeFilter = { isActive: true };

// Related: same category or brand, excluding itself
const related = async (product, limit = 8) =>
  Product.find({
    ...activeFilter,
    _id: { $ne: product._id },
    $or: [{ category: product.category }, ...(product.brand ? [{ brand: product.brand }] : [])],
  })
    .sort({ soldCount: -1, ratings: -1 })
    .limit(limit);

// Frequently bought together: co-occurrence in past orders
const frequentlyBought = async (productId, limit = 4) => {
  const rows = await Order.aggregate([
    { $match: { 'items.product': productId, status: { $nin: ['cancelled', 'refunded'] } } },
    { $unwind: '$items' },
    { $match: { 'items.product': { $ne: productId } } },
    { $group: { _id: '$items.product', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
  if (!rows.length) return [];
  const products = await Product.find({ ...activeFilter, _id: { $in: rows.map((r) => r._id) } });
  const order = new Map(rows.map((r, i) => [String(r._id), i]));
  return products.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
};

// Personalised: categories/brands from browsing history + past purchases
const forUser = async (userId, limit = 12) => {
  const user = await User.findById(userId).select('viewedProducts');
  const orders = await Order.find({ user: userId, status: { $nin: ['cancelled', 'refunded'] } }).select('items.product').limit(50);
  const purchasedIds = orders.flatMap((o) => o.items.map((i) => String(i.product)));
  const seedIds = [...new Set([...(user?.viewedProducts || []).map(String), ...purchasedIds])];

  if (!seedIds.length) {
    return Product.find(activeFilter).sort({ soldCount: -1, ratings: -1 }).limit(limit);
  }

  const seeds = await Product.find({ _id: { $in: seedIds } }).select('category brand');
  const cats = [...new Set(seeds.map((p) => String(p.category)).filter((c) => c !== 'undefined'))];
  const brands = [...new Set(seeds.map((p) => p.brand).filter(Boolean))];

  const results = await Product.find({
    ...activeFilter,
    _id: { $nin: purchasedIds },
    $or: [{ category: { $in: cats } }, { brand: { $in: brands } }],
  })
    .sort({ ratings: -1, soldCount: -1 })
    .limit(limit);

  if (results.length >= limit) return results;
  const fill = await Product.find({ ...activeFilter, _id: { $nin: [...results.map((r) => r._id), ...purchasedIds] } })
    .sort({ soldCount: -1 })
    .limit(limit - results.length);
  return [...results, ...fill];
};

module.exports = { related, frequentlyBought, forUser };
