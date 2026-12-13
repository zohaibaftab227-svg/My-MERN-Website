const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Seller store details (only filled when role === 'seller')
const sellerProfileSchema = new mongoose.Schema(
  {
    storeName: { type: String, trim: true },
    description: String,
    phone: String,
    city: String,
    address: String,
    cnic: String,
    logo: String,
    status: { type: String, enum: ['pending_review', 'active', 'suspended'], default: 'active' },
    feeStatus: { type: String, enum: ['pending', 'paid'], default: 'paid' },
    feePaymentReference: { type: String, trim: true, maxlength: 100 },
    feePaidAt: Date,
    feeVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    kycDocuments: {
      cnicFront: { fileId: String, mimeType: String },
      cnicBack: { fileId: String, mimeType: String },
      selfie: { fileId: String, mimeType: String },
    },
    commissionRate: { type: Number, default: 0, min: 0, max: 50 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 12, select: false },
    role: { type: String, enum: ['superadmin', 'admin', 'inventory_manager', 'seller', 'customer'], default: 'customer' },
    tokenVersion: { type: Number, default: 0, min: 0 },
    phone: String,
    address: String,
    isActive: { type: Boolean, default: true },
    sellerProfile: sellerProfileSchema,
    walletBalance: { type: Number, default: 0 }, // seller earnings available to withdraw (PKR)
    // last 30 viewed product ids (browsing history for recommendations)
    viewedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
