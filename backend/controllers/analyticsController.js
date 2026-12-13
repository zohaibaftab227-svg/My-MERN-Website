const asyncHandler = require('../utils/asyncHandler');
const analytics = require('../services/analyticsService');

exports.dashboard = asyncHandler(async (req, res) => res.json(await analytics.dashboard()));
exports.sales = asyncHandler(async (req, res) => {
  const period = ['daily', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'daily';
  res.json(await analytics.sales(period));
});
exports.profitable = asyncHandler(async (req, res) => res.json(await analytics.profitable()));
exports.slowMoving = asyncHandler(async (req, res) => res.json(await analytics.slowMoving()));
exports.comparison = asyncHandler(async (req, res) => res.json(await analytics.comparison()));
