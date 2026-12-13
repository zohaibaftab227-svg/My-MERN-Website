const mongoose = require('mongoose');

// Complete audit trail of every stock movement
const inventoryLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, enum: ['in', 'out', 'adjustment'], required: true },
    quantity: { type: Number, required: true }, // signed change (+in / -out)
    balanceAfter: Number,
    reason: String, // order | order_cancelled | order_refunded | purchase | adjustment | ...
    reference: String, // order id / PO id
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);
