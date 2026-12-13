const mongoose = require('mongoose');

// Seller wallet ledger: sale credits, refund debits, payouts to JazzCash / Easypaisa / bank
const walletTransactionSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['sale', 'refund', 'payout', 'adjustment'], required: true },
    amount: { type: Number, required: true }, // signed (+ credit / - debit)
    balanceAfter: Number,
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    description: String,
    method: { kind: String, label: String, accountTitle: String, masked: String }, // payout destination snapshot
    reference: String,
    status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema);
