const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: String,
    email: String,
    phone: String,
    address: String,
    company: String,
    isActive: { type: Boolean, default: true },
    payments: [
      {
        amount: { type: Number, required: true },
        method: { type: String, default: 'bank' },
        note: String,
        purchaseOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder' },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Supplier', supplierSchema);
