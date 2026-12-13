const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex } = require('../utils/helpers');
const { ALL_ROLES } = require('../utils/roles');
const { removeKycDocuments } = require('../services/kycService');

const safeUser = (user) => {
  const result = user.toObject ? user.toObject() : { ...user };
  if (result.sellerProfile) {
    delete result.sellerProfile.kycDocuments;
    delete result.sellerProfile.feePaymentReference;
    delete result.sellerProfile.feeVerifiedBy;
    delete result.sellerProfile.cnic;
  }
  return result;
};

exports.list = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.role) q.role = req.query.role;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    q.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(q).sort({ createdAt: -1 }).select('-viewedProducts');
  res.json(users.map(safeUser));
});

exports.setRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!ALL_ROLES.includes(role)) throw httpError(400, 'Invalid role');
  if (role === 'seller') throw httpError(400, 'Seller accounts must complete the fee and identity verification process');
  if (String(req.user._id) === req.params.id) throw httpError(400, 'You cannot change your own role');
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw httpError(404, 'User not found');
  res.json(safeUser(user));
});

exports.setStatus = asyncHandler(async (req, res) => {
  if (String(req.user._id) === req.params.id) throw httpError(400, 'You cannot deactivate yourself');
  const target = await User.findById(req.params.id);
  if (!target) throw httpError(404, 'User not found');
  // plain admins cannot touch super admins
  if (target.role === 'superadmin' && req.user.role !== 'superadmin') throw httpError(403, 'Only a super admin can modify a super admin');
  target.isActive = Boolean(req.body.isActive);
  await target.save();
  res.json(safeUser(target));
});

exports.remove = asyncHandler(async (req, res) => {
  if (String(req.user._id) === req.params.id) throw httpError(400, 'You cannot delete yourself');
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  const deletion = await User.deleteOne({ _id: user._id });
  if (deletion.deletedCount !== 1) throw httpError(404, 'User not found');
  await removeKycDocuments(user.sellerProfile?.kycDocuments);
  res.json({ message: 'User deleted' });
});
