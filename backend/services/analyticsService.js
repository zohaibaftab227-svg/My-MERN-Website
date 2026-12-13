const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const VALID = { status: { $nin: ['cancelled', 'refunded'] } };

const dashboard = async () => {
  const [revAgg, totalOrders, totalProducts, totalCustomers, pendingOrders, best, monthly] = await Promise.all([
    Order.aggregate([{ $match: VALID }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    Order.countDocuments(),
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ status: 'pending' }),
    Order.aggregate([
      { $match: VALID },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, sold: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { sold: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, product: '$_id', name: 1, sold: 1, revenue: 1 } },
    ]),
    Order.aggregate([
      { $match: { ...VALID, createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', revenue: 1, orders: 1 } },
    ]),
  ]);
  return { totalRevenue: Math.round((revAgg[0]?.total || 0) * 100) / 100, totalOrders, totalProducts, totalCustomers, pendingOrders, bestSelling: best, monthlySales: monthly };
};

const sales = async (period = 'daily') => {
  const now = new Date();
  let since;
  let format;
  if (period === 'monthly') {
    since = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    format = '%Y-%m';
  } else if (period === 'weekly') {
    since = new Date(now.getTime() - 12 * 7 * 24 * 3600 * 1000);
    format = '%G-W%V';
  } else {
    since = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
    format = '%Y-%m-%d';
  }
  return Order.aggregate([
    { $match: { ...VALID, createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format, date: '$createdAt' } }, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, label: '$_id', revenue: { $round: ['$revenue', 2] }, orders: 1 } },
  ]);
};

const profitable = async () =>
  Order.aggregate([
    { $match: VALID },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        sold: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        cost: { $sum: { $multiply: [{ $ifNull: ['$items.costPrice', 0] }, '$items.quantity'] } },
      },
    },
    { $addFields: { profit: { $round: [{ $subtract: ['$revenue', '$cost'] }, 2] } } },
    { $sort: { profit: -1 } },
    { $limit: 10 },
    { $project: { _id: 0, name: 1, profit: 1, revenue: { $round: ['$revenue', 2] }, sold: 1 } },
  ]);

const slowMoving = async () => {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const sold = await Order.aggregate([
    { $match: { ...VALID, createdAt: { $gte: since } } },
    { $unwind: '$items' },
    { $group: { _id: '$items.product', qty: { $sum: '$items.quantity' } } },
  ]);
  const map = new Map(sold.map((s) => [String(s._id), s.qty]));
  const products = await Product.find({ isActive: true, stock: { $gt: 0 } });
  return products
    .map((p) => ({ name: p.name, stock: p.stock, sold30d: map.get(String(p._id)) || 0 }))
    .sort((a, b) => a.sold30d - b.sold30d || b.stock - a.stock)
    .slice(0, 10);
};

const comparison = async () => {
  const now = new Date();
  const curStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const rev = async (from, to) => {
    const r = await Order.aggregate([{ $match: { ...VALID, createdAt: { $gte: from, $lt: to } } }, { $group: { _id: null, t: { $sum: '$totalPrice' } } }]);
    return Math.round((r[0]?.t || 0) * 100) / 100;
  };
  const currentMonth = await rev(curStart, new Date(now.getFullYear(), now.getMonth() + 1, 1));
  const previousMonth = await rev(prevStart, curStart);
  const changePercent = previousMonth ? Math.round(((currentMonth - previousMonth) / previousMonth) * 1000) / 10 : currentMonth ? 100 : 0;
  return { currentMonth, previousMonth, changePercent };
};

module.exports = { dashboard, sales, profitable, slowMoving, comparison };
