const Notification = require('../models/Notification');
const { getIO } = require('../socket');

const emit = (room, doc) => {
  const io = getIO();
  if (io) io.to(room).emit('notification', doc);
};

// Notify one specific user
const notifyUser = async (userId, { title, message, type = 'info', link }) => {
  const doc = await Notification.create({ user: userId, title, message, type, link });
  emit(`user:${userId}`, doc);
  return doc;
};

// Broadcast to one or more roles (one doc per role so each role sees it once)
const notifyRoles = async (roles, { title, message, type = 'info', link }) => {
  const out = [];
  for (const role of [].concat(roles)) {
    const doc = await Notification.create({ role, title, message, type, link });
    emit(`role:${role}`, doc);
    out.push(doc);
  }
  return out;
};

module.exports = { notifyUser, notifyRoles };
