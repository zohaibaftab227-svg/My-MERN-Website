const Product = require('../models/Product');
const Order = require('../models/Order');
const { suggestedReorder } = require('./inventoryService');

// Sales-based stock prediction using the last 30 days of orders
const predictions = async (productFilter = {}) => {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const sold = await Order.aggregate([
    { $match: { createdAt: { $gte: since }, status: { $nin: ['cancelled', 'refunded'] } } },
    { $unwind: '$items' },
    { $group: { _id: '$items.product', qty: { $sum: '$items.quantity' } } },
  ]);
  const soldMap = new Map(sold.map((s) => [String(s._id), s.qty]));
  const products = await Product.find({ isActive: true, ...productFilter });

  const rows = products.map((p) => {
    const qty30 = soldMap.get(String(p._id)) || 0;
    const avgDailySales = Math.round((qty30 / 30) * 100) / 100;
    const predictedDemand30d = Math.ceil(avgDailySales * 30);
    const daysOfStockLeft = avgDailySales > 0 ? Math.floor(p.stock / avgDailySales) : null;
    const reorderSuggestion = Math.max(0, Math.ceil(predictedDemand30d + p.lowStockThreshold - p.stock));
    return { product: { _id: p._id, name: p.name, sku: p.sku, stock: p.stock }, avgDailySales, daysOfStockLeft, predictedDemand30d, reorderSuggestion, fastSelling: false, _qty: qty30 };
  });

  // fast-selling = top quartile of products that actually sold
  const withSales = rows.filter((r) => r._qty > 0).map((r) => r._qty).sort((a, b) => b - a);
  const cutoff = withSales.length ? withSales[Math.max(0, Math.ceil(withSales.length / 4) - 1)] : Infinity;
  rows.forEach((r) => {
    r.fastSelling = r._qty > 0 && r._qty >= cutoff;
    delete r._qty;
  });
  return rows.sort((a, b) => b.predictedDemand30d - a.predictedDemand30d);
};

module.exports = { predictions, suggestedReorder };
