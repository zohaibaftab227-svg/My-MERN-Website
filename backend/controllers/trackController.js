const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { DELIVERY_DAYS } = require('../utils/constants');

// Public: anyone with the tracking ID can see delivery progress (no personal data is returned)
exports.track = asyncHandler(async (req, res) => {
  const id = String(req.params.trackingId || '').trim().toUpperCase();
  if (!/^AM-[A-Z0-9]{10}$/.test(id)) throw httpError(400, 'Tracking IDs look like AM-XXXXXXXXXX');
  const order = await Order.findOne({ trackingId: id }).populate('seller', 'sellerProfile.storeName name');
  if (!order) throw httpError(404, 'No order found for this tracking ID');
  const eta = new Date(order.createdAt.getTime() + DELIVERY_DAYS * 24 * 3600 * 1000);
  res.json({
    trackingId: order.trackingId,
    status: order.status,
    statusHistory: order.statusHistory,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    placedAt: order.createdAt,
    estimatedDelivery: ['delivered', 'cancelled', 'refunded'].includes(order.status) ? null : eta,
    courier: order.courier,
    courierTrackingNumber: order.trackingNumber,
    shipTo: order.shippingAddress?.city,
    soldBy: order.seller?.sellerProfile?.storeName || order.seller?.name || 'ApnaMart',
    items: order.items.map((i) => ({ name: i.name, image: i.image, quantity: i.quantity })),
  });
});

// Public store page data
exports.store = asyncHandler(async (req, res) => {
  const seller = await User.findOne({ _id: req.params.id, role: 'seller' }).select('name createdAt sellerProfile');
  if (!seller || seller.sellerProfile?.status === 'suspended') throw httpError(404, 'Store not found');
  const productCount = await Product.countDocuments({ seller: seller._id, isActive: true });
  res.json({
    _id: seller._id,
    storeName: seller.sellerProfile?.storeName || seller.name,
    description: seller.sellerProfile?.description,
    city: seller.sellerProfile?.city,
    logo: seller.sellerProfile?.logo,
    since: seller.createdAt,
    productCount,
  });
});
