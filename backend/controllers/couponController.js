const Coupon = require('../models/Coupon');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { pick, round2, money } = require('../utils/helpers');
const { notifyRoles } = require('../services/notificationService');

const FIELDS = ['code', 'type', 'value', 'minOrderAmount', 'maxDiscount', 'expiresAt', 'usageLimit', 'isActive'];

// Validate a coupon against a subtotal and compute the discount (shared with order placement)
const computeDiscount = async (code, subtotal) => {
  const coupon = await Coupon.findOne({ code: String(code || '').toUpperCase().trim() });
  if (!coupon || !coupon.isActive) throw httpError(400, 'Invalid coupon code');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw httpError(400, 'This coupon has expired');
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw httpError(400, 'This coupon has reached its usage limit');
  if (subtotal < coupon.minOrderAmount) throw httpError(400, `Minimum order amount for this coupon is ${money(coupon.minOrderAmount)}`);
  let discount = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount);
  discount = round2(Math.min(discount, subtotal));
  return { coupon, discountAmount: discount };
};
exports.computeDiscount = computeDiscount;

exports.validate = asyncHandler(async (req, res) => {
  const subtotal = Number(req.body.subtotal);
  if (Number.isNaN(subtotal) || subtotal < 0) throw httpError(400, 'A valid subtotal is required');
  const { coupon, discountAmount } = await computeDiscount(req.body.code, subtotal);
  res.json({ code: coupon.code, discountAmount, type: coupon.type, value: coupon.value });
});

exports.list = asyncHandler(async (req, res) => res.json(await Coupon.find().sort({ createdAt: -1 })));

exports.create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (!data.code || data.value === undefined) throw httpError(400, 'Code and value are required');
  if (data.type === 'percent' && Number(data.value) > 100) throw httpError(400, 'Percent discount cannot exceed 100');
  const coupon = await Coupon.create(data);
  if (coupon.isActive) {
    await notifyRoles('customer', {
      title: 'New discount available',
      message: `Use code ${coupon.code} to get ${coupon.type === 'percent' ? `${coupon.value}% off` : `${money(coupon.value)} off`}.`,
      type: 'discount',
      link: '/cart',
    });
  }
  res.status(201).json(coupon);
});

exports.update = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (data.type === 'percent' && Number(data.value) > 100) throw httpError(400, 'Percent discount cannot exceed 100');
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw httpError(404, 'Coupon not found');
  Object.assign(coupon, data);
  await coupon.save();
  res.json(coupon);
});

exports.remove = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw httpError(404, 'Coupon not found');
  res.json({ message: 'Coupon deleted' });
});
