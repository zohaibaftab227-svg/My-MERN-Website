const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    brand: { type: String, trim: true },
    stock: { type: Number, default: 0, min: 0 },
    sku: { type: String, unique: true, sparse: true },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    images: [String],
    expiryDate: Date,
    warehouse: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // marketplace seller who owns the listing
    ratings: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text' });
productSchema.index({ category: 1, price: 1 });

module.exports = mongoose.model('Product', productSchema);
