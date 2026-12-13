const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { round2 } = require('../utils/helpers');
const { notifyUser } = require('../services/notificationService');
const { readKycDocument } = require('../services/kycService');

// All sellers with a few performance numbers
exports.list = asyncHandler(async (req, res) => {
  const sellers = await User.find({ role: 'seller' }).sort({ createdAt: -1 });
  const ids = sellers.map((s) => s._id);
  const [prods, ords] = await Promise.all([
    Product.aggregate([{ $match: { seller: { $in: ids } } }, { $group: { _id: '$seller', n: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { seller: { $in: ids }, status: { $nin: ['cancelled', 'refunded'] } } },
        { $group: { _id: '$seller', orders: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } },
    ]),
  ]);
  const pm = new Map(prods.map((p) => [String(p._id), p.n]));
  const om = new Map(ords.map((o) => [String(o._id), o]));
  res.json(sellers.map((s) => ({
    _id: s._id,
    name: s.name,
    email: s.email,
    createdAt: s.createdAt,
    isActive: s.isActive,
    storeName: s.sellerProfile?.storeName,
    city: s.sellerProfile?.city,
    phone: s.sellerProfile?.phone || s.phone,
    status: s.sellerProfile?.status || 'active',
    feeStatus: s.sellerProfile?.feeStatus || 'paid',
    feePaymentReference: s.sellerProfile?.feePaymentReference || '',
    hasKycDocuments: Boolean(s.sellerProfile?.kycDocuments?.cnicFront?.fileId && s.sellerProfile?.kycDocuments?.cnicBack?.fileId && s.sellerProfile?.kycDocuments?.selfie?.fileId),
    walletBalance: round2(s.walletBalance || 0),
    products: pm.get(String(s._id)) || 0,
    orders: om.get(String(s._id))?.orders || 0,
    revenue: round2(om.get(String(s._id))?.revenue || 0),
  })));
});

exports.kycDocument = asyncHandler(async (req, res) => {
  const seller = await User.findOne({ _id: req.params.id, role: 'seller' }).select('sellerProfile.kycDocuments');
  if (!seller) throw httpError(404, 'Seller not found');
  const { buffer, mimeType } = await readKycDocument(seller.sellerProfile?.kycDocuments, req.params.documentType);
  res.set('Cache-Control', 'private, no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type(mimeType).send(buffer);
});

exports.approve = asyncHandler(async (req, res) => {
  const seller = await User.findOne({ _id: req.params.id, role: 'seller' });
  if (!seller) throw httpError(404, 'Seller not found');
  const profile = seller.sellerProfile;
  const docs = profile?.kycDocuments;
  if (profile?.status !== 'pending_review') throw httpError(400, 'Only pending seller applications can be approved');
  if (!profile.feePaymentReference || !docs?.cnicFront?.fileId || !docs?.cnicBack?.fileId || !docs?.selfie?.fileId) {
    throw httpError(400, 'Seller application is missing the fee reference or required KYC documents');
  }
  profile.feeStatus = 'paid';
  profile.feePaidAt = new Date();
  profile.feeVerifiedBy = req.user._id;
  profile.status = 'active';
  await seller.save();
  await notifyUser(seller._id, {
    title: 'Seller account approved',
    message: 'Your JazzCash fee and identity documents were approved. Your store is now active.',
    type: 'info',
    link: '/seller',
  });
  res.json({ _id: seller._id, status: profile.status, feeStatus: profile.feeStatus });
});

// Suspend (hides all listings) or re-activate a seller
exports.setStatus = asyncHandler(async (req, res) => {
  const status = req.body.status;
  if (!['active', 'suspended'].includes(status)) throw httpError(400, 'Status must be active or suspended');
  const seller = await User.findOne({ _id: req.params.id, role: 'seller' });
  if (!seller) throw httpError(404, 'Seller not found');
  if (status === 'active' && seller.sellerProfile?.feeStatus !== 'paid') throw httpError(400, 'Verify the seller fee before activating this account');
  if (status === 'active' && seller.sellerProfile?.status === 'pending_review') throw httpError(400, 'Approve the pending seller application instead');
  seller.sellerProfile = { ...(seller.sellerProfile?.toObject?.() || {}), status };
  await seller.save();
  await Product.updateMany({ seller: seller._id }, { isActive: status === 'active' });
  await notifyUser(seller._id, {
    title: status === 'active' ? 'Store re-activated' : 'Store suspended',
    message: status === 'active' ? 'Your store is live again.' : 'Your store has been suspended and your listings are hidden. Contact ApnaMart support.',
    type: 'info',
    link: '/seller',
  });
  res.json({ _id: seller._id, status });
});
