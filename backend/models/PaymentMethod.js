const mongoose = require('mongoose');

// Saved payment methods.
//  customers: cards (only brand + last4 + expiry are stored, never the full number or CVC)
//  sellers:   payout accounts (JazzCash, Easypaisa, bank)
const paymentMethodSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['card', 'jazzcash', 'easypaisa', 'bank'], required: true },
    label: String,
    accountTitle: String, // card holder / account holder name
    accountNumber: String, // mobile number (JazzCash/Easypaisa) or IBAN/account (bank)
    bankName: String,
    brand: String,
    last4: String,
    expiry: String, // MM/YY (cards)
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);
