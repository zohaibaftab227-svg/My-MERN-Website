const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { round2, toPosInt } = require('../utils/helpers');
const { generatePONumber } = require('../utils/invoice');
const inventory = require('../services/inventoryService');
const { notifyRoles } = require('../services/notificationService');

exports.list = asyncHandler(async (req, res) => {
  const q = req.query.status ? { status: req.query.status } : {};
  res.json(await PurchaseOrder.find(q).populate('supplier', 'name').populate('items.product', 'name sku stock').sort({ createdAt: -1 }));
});

exports.create = asyncHandler(async (req, res) => {
  const { supplier, items, expectedDate, notes } = req.body;
  if (!(await Supplier.exists({ _id: supplier }))) throw httpError(400, 'A valid supplier is required');
  if (!Array.isArray(items) || !items.length) throw httpError(400, 'Add at least one item');
  const clean = [];
  for (const i of items) {
    const quantity = toPosInt(i.quantity);
    const unitCost = Number(i.unitCost);
    if (Number.isNaN(quantity) || !(unitCost >= 0)) throw httpError(400, 'Each item needs a positive quantity and a valid unit cost');
    if (!(await Product.exists({ _id: i.product }))) throw httpError(400, 'One of the products does not exist');
    clean.push({ product: i.product, quantity, unitCost });
  }
  const po = await PurchaseOrder.create({
    poNumber: await generatePONumber(),
    supplier,
    items: clean,
    totalCost: round2(clean.reduce((s, i) => s + i.quantity * i.unitCost, 0)),
    expectedDate: expectedDate || undefined,
    notes,
    createdBy: req.user._id,
  });
  res.status(201).json(po);
});

// Receive goods: stock goes IN atomically, logged, supplier cost updated
exports.receive = asyncHandler(async (req, res) => {
  // atomically claim the PO so it can never be received twice
  const po = await PurchaseOrder.findOneAndUpdate({ _id: req.params.id, status: 'ordered' }, { status: 'received', receivedAt: new Date() }, { new: true });
  if (!po) throw httpError(400, 'Purchase order not found or already processed');
  for (const item of po.items) {
    const updated = await inventory.incrementStock(item.product, item.quantity);
    if (!updated) continue;
    await Product.updateOne({ _id: item.product }, { costPrice: item.unitCost, supplier: po.supplier });
    await inventory.logMovement({ product: item.product, type: 'in', quantity: item.quantity, balanceAfter: updated.stock, reason: 'purchase', reference: po._id, user: req.user._id });
  }
  await notifyRoles(['inventory_manager', 'admin', 'superadmin'], { title: 'Stock received', message: `Purchase order ${po.poNumber} was received and stock updated.`, type: 'stock_in', link: '/admin/purchase-orders' });
  res.json(po);
});

exports.cancel = asyncHandler(async (req, res) => {
  const po = await PurchaseOrder.findOneAndUpdate({ _id: req.params.id, status: 'ordered' }, { status: 'cancelled' }, { new: true });
  if (!po) throw httpError(400, 'Purchase order not found or already processed');
  res.json(po);
});
