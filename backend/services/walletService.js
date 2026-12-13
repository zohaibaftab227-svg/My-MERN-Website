const Order = require('../models/Order');
const User = require('../models/User');
const WalletTransaction = require('../models/WalletTransaction');
const { round2, money } = require('../utils/helpers');
const { notifyUser } = require('./notificationService');

// Credit the seller's wallet once an order is paid (card success, or COD delivered).
// Idempotent: the sellerCredited flag is claimed atomically.
const creditSeller = async (order) => {
  if (!order.seller) return null;
  const claimed = await Order.findOneAndUpdate({ _id: order._id, sellerCredited: false }, { $set: { sellerCredited: true } }, { new: true });
  if (!claimed) return null;

  const commission = 0;
  const earning = round2(order.totalPrice);
  await Order.updateOne({ _id: order._id }, { commission, sellerEarning: earning });
  order.sellerCredited = true;
  order.commission = commission;
  order.sellerEarning = earning;

  const updated = await User.findOneAndUpdate({ _id: order.seller }, { $inc: { walletBalance: earning } }, { new: true });
  await WalletTransaction.create({
    seller: order.seller,
    type: 'sale',
    amount: earning,
    balanceAfter: updated.walletBalance,
    order: order._id,
    description: `Full payment for sale ${order.trackingId}`,
  });
  await notifyUser(order.seller, {
    title: 'Payment received',
    message: `${money(earning)} was added to your wallet for order ${order.trackingId}, with no sale deduction.`,
    type: 'payment',
    link: '/seller/payments',
  });
  return updated;
};

// Take the money back when an already-credited order is cancelled or refunded
const reverseSeller = async (order, reason = 'Refund') => {
  if (!order.seller) return null;
  const claimed = await Order.findOneAndUpdate({ _id: order._id, sellerCredited: true, sellerReversed: false }, { $set: { sellerReversed: true } }, { new: true });
  if (!claimed) return null;
  const updated = await User.findOneAndUpdate({ _id: order.seller }, { $inc: { walletBalance: -claimed.sellerEarning } }, { new: true });
  await WalletTransaction.create({
    seller: order.seller,
    type: 'refund',
    amount: -claimed.sellerEarning,
    balanceAfter: updated.walletBalance,
    order: order._id,
    description: `${reason} for ${order.trackingId}`,
  });
  await notifyUser(order.seller, {
    title: 'Order refunded',
    message: `${money(claimed.sellerEarning)} was deducted from your wallet (${reason.toLowerCase()} ${order.trackingId}).`,
    type: 'payment',
    link: '/seller/payments',
  });
  return updated;
};

module.exports = { creditSeller, reverseSeller };
