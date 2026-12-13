const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const mine = (user) => ({ $or: [{ user: user._id }, { role: user.role }] });

// isRead is computed per requesting user (broadcasts use readBy)
const present = (n, user) => {
  const o = n.toObject();
  o.isRead = n.user ? n.isRead : (n.readBy || []).some((id) => String(id) === String(user._id));
  delete o.readBy;
  return o;
};

exports.list = asyncHandler(async (req, res) => {
  const list = await Notification.find(mine(req.user)).sort({ createdAt: -1 }).limit(50);
  res.json(list.map((n) => present(n, req.user)));
});

exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOne({ _id: req.params.id, ...mine(req.user) });
  if (!n) throw httpError(404, 'Notification not found');
  if (n.user) n.isRead = true;
  else if (!n.readBy.some((id) => String(id) === String(req.user._id))) n.readBy.push(req.user._id);
  await n.save();
  res.json(present(n, req.user));
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  await Notification.updateMany({ role: req.user.role, readBy: { $ne: req.user._id } }, { $addToSet: { readBy: req.user._id } });
  res.json({ message: 'All notifications marked as read' });
});
