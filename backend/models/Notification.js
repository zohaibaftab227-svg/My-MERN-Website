const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // specific recipient
    role: String, // or broadcast to a role
    title: { type: String, required: true },
    message: String,
    type: { type: String, default: 'info' },
    link: String,
    isRead: { type: Boolean, default: false }, // for user-specific notifications
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // for role broadcasts
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
