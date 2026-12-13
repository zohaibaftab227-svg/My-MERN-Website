const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const getJwtSecret = require('../utils/getJwtSecret');
const isCurrentToken = require('../utils/isCurrentToken');

// Require a valid JWT and attach req.user
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw httpError(401, 'Not authorized, token missing');
  let decoded;
  const secret = getJwtSecret();
  try {
    decoded = jwt.verify(header.split(' ')[1], secret);
  } catch (e) {
    throw httpError(401, 'Not authorized, token invalid or expired');
  }
  const user = await User.findById(decoded.id);
  if (!user) throw httpError(401, 'User no longer exists');
  if (!user.isActive) throw httpError(403, 'Your account has been deactivated');
  if (!isCurrentToken(decoded, user)) throw httpError(401, 'Your session has expired. Please sign in again.');
  req.user = user;
  next();
});

// Like protect but never fails: sets req.user when a valid token exists
const optionalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const secret = getJwtSecret();
    try {
      const decoded = jwt.verify(header.split(' ')[1], secret);
      const user = await User.findById(decoded.id);
      if (user && user.isActive && isCurrentToken(decoded, user)) req.user = user;
    } catch (e) {
      /* ignore */
    }
  }
  next();
});

// Role-based access: authorize('admin', 'superadmin') or authorize(ROLES_ARRAY)
const authorize = (...roles) => {
  const allowed = roles.flat();
  return (req, res, next) => {
    if (!req.user) return next(httpError(401, 'Not authorized'));
    if (!allowed.includes(req.user.role)) return next(httpError(403, 'You do not have permission to perform this action'));
    next();
  };
};

module.exports = { protect, optionalAuth, authorize };
