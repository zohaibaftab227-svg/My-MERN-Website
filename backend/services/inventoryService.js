const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const httpError = require('../utils/httpError');
const { notifyRoles, notifyUser } = require('./notificationService');

// Suggested reorder quantity: refill to 3x the threshold (minimum 10)
const suggestedReorder = (p) => Math.max(10, p.lowStockThreshold * 3 - p.stock);

// Atomically decrement stock only when enough stock exists (prevents overselling).
// Returns the updated product or null when stock is insufficient.
const decrementStock = (productId, qty) =>
  Product.findOneAndUpdate(
    { _id: productId, isActive: true, stock: { $gte: qty } },
    { $inc: { stock: -qty, soldCount: qty } },
    { new: true }
  );

// Atomically add stock back (cancel / refund / purchase / adjustment)
const incrementStock = (productId, qty, countAsSold = false) =>
  Product.findOneAndUpdate(
    { _id: productId },
    { $inc: { stock: qty, ...(countAsSold ? { soldCount: -qty } : {}) } },
    { new: true }
  );

const logMovement = ({ product, type, quantity, balanceAfter, reason, reference, user }) =>
  InventoryLog.create({ product, type, quantity, balanceAfter, reason, reference: reference ? String(reference) : undefined, user });

// Send low-stock / out-of-stock alerts to inventory managers and admins
const checkLowStock = async (product) => {
  if (!product || product.stock > product.lowStockThreshold) return;
  const out = product.stock <= 0;
  const payload = {
    title: out ? `Out of stock: ${product.name}` : `Low stock: ${product.name}`,
    message: out
      ? `${product.name} (${product.sku || 'no SKU'}) is out of stock. Suggested reorder quantity: ${suggestedReorder(product)}.`
      : `${product.name} has only ${product.stock} left (minimum ${product.lowStockThreshold}). Suggested reorder quantity: ${suggestedReorder(product)}.`,
    type: out ? 'out_of_stock' : 'low_stock',
  };
  // marketplace products alert their own seller; platform products alert inventory managers and admins
  if (product.seller) await notifyUser(product.seller, { ...payload, link: '/seller/inventory' });
  else await notifyRoles(['inventory_manager', 'admin', 'superadmin'], { ...payload, link: '/admin/inventory' });
};

// Manual / generic stock change with audit log. delta may be negative.
const changeStock = async ({ productId, delta, reason, reference, user, type }) => {
  if (!delta) throw httpError(400, 'Quantity must not be zero');
  let updated;
  if (delta < 0) {
    updated = await Product.findOneAndUpdate({ _id: productId, stock: { $gte: -delta } }, { $inc: { stock: delta } }, { new: true });
    if (!updated) throw httpError(400, 'Insufficient stock for this adjustment');
  } else {
    updated = await Product.findOneAndUpdate({ _id: productId }, { $inc: { stock: delta } }, { new: true });
    if (!updated) throw httpError(404, 'Product not found');
  }
  await logMovement({
    product: productId,
    type: type || (delta > 0 ? 'in' : 'out'),
    quantity: delta,
    balanceAfter: updated.stock,
    reason,
    reference,
    user,
  });
  await checkLowStock(updated);
  return updated;
};

const stockStatus = (p) => (p.stock <= 0 ? 'out' : p.stock <= p.lowStockThreshold ? 'low' : 'ok');

module.exports = { suggestedReorder, decrementStock, incrementStock, logMovement, checkLowStock, changeStock, stockStatus };
