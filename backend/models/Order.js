const mongoose = require('mongoose');

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

// One order = items from ONE seller. A checkout with several sellers creates several orders sharing an orderGroup.
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    guestAccessTokenHash: { type: String, select: false, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    orderGroup: { type: String, index: true },
    trackingId: { type: String, unique: true, sparse: true }, // ApnaMart tracking ID shown to the customer
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: String,
        image: String,
        price: Number,
        costPrice: { type: Number, default: 0 },
        quantity: Number,
      },
    ],
    shippingAddress: { fullName: String, phone: String, email: String, address: String, city: String, postalCode: String, country: String },
    paymentMethod: { type: String, enum: ['card', 'cod'], default: 'cod' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    itemsPrice: Number,
    discount: { type: Number, default: 0 },
    shippingPrice: { type: Number, default: 0 },
    totalPrice: Number,
    couponCode: String,
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    statusHistory: [{ status: String, date: { type: Date, default: Date.now } }],
    trackingNumber: String, // courier consignment number added by the seller on shipping
    courier: String,
    invoiceNumber: String,
    refundReason: String,
    stockRestored: { type: Boolean, default: false },
    // seller wallet bookkeeping (idempotency flags)
    commission: { type: Number, default: 0 },
    sellerEarning: { type: Number, default: 0 },
    sellerCredited: { type: Boolean, default: false },
    sellerReversed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Order', orderSchema);
