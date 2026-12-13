const httpError = require('../utils/httpError');

// Seller routes: user must be a seller whose store is not suspended
const activeSeller = (req, res, next) => {
  if (!req.user || req.user.role !== 'seller') return next(httpError(403, 'Seller account required'));
  if (req.user.sellerProfile?.status === 'suspended') return next(httpError(403, 'Your seller account is suspended. Please contact ApnaMart support.'));
  if (req.user.sellerProfile?.status !== 'active') return next(httpError(403, 'Your seller application is awaiting admin approval.'));
  if (req.user.sellerProfile?.feeStatus !== 'paid') return next(httpError(403, 'Your seller fee must be verified before using seller tools.'));
  next();
};

module.exports = { activeSeller };
