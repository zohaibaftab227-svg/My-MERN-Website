const mongoose = require('mongoose');
const httpError = require('./httpError');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

// Throws 400 when the value is not a valid ObjectId
const assertId = (id, label = 'id') => {
  if (!isValidId(id)) throw httpError(400, `Invalid ${label}`);
  return id;
};

// Escape user input before using it inside a RegExp
const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Format PKR amounts for notifications / messages
const money = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// Parse positive integer (returns NaN when invalid)
const toPosInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : NaN;
};

// Pagination helper -> { page, limit, skip }
const paginate = (query, defLimit = 20, maxLimit = 100) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

// Short readable order reference
const shortId = (id) => String(id).slice(-6).toUpperCase();

// Pick only allowed keys from an object (ignoring undefined)
const pick = (obj = {}, keys = []) =>
  keys.reduce((acc, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

// router.param handler: reject malformed ObjectIds with 400 instead of a 500 CastError
const checkObjectId = (req, res, next, val, name) => {
  if (!isValidId(val)) return next(httpError(400, `Invalid ${name}`));
  next();
};

module.exports = { money, isValidId, assertId, escapeRegex, round2, toPosInt, paginate, shortId, pick, checkObjectId };
