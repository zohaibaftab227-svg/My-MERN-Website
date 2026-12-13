const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, paginate, pick, isValidId } = require('../utils/helpers');
const { saveFiles } = require('../middleware/upload');
const recommendation = require('../services/recommendationService');
const inventory = require('../services/inventoryService');
const { ROLES } = require('../utils/roles');

const STORE = { path: 'seller', select: 'sellerProfile.storeName name' };
const newSku = () => `AM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

const FIELDS = ['name', 'description', 'price', 'costPrice', 'category', 'brand', 'stock', 'sku', 'lowStockThreshold', 'images', 'expiryDate', 'warehouse', 'supplier', 'isActive'];

// Collect a category id plus all its descendants
const categoryTree = async (id) => {
  const all = await Category.find().select('_id parent');
  const ids = [String(id)];
  let added = true;
  while (added) {
    added = false;
    all.forEach((c) => {
      if (c.parent && ids.includes(String(c.parent)) && !ids.includes(String(c._id))) {
        ids.push(String(c._id));
        added = true;
      }
    });
  }
  return ids;
};

exports.list = asyncHandler(async (req, res) => {
  const { search, category, brand, minPrice, maxPrice, minRating, sort, seller } = req.query;
  const q = { isActive: true };
  if (seller) {
    if (!isValidId(seller)) throw httpError(400, 'Invalid seller');
    q.seller = seller;
  }
  if (search) q.name = new RegExp(escapeRegex(search), 'i');
  if (category) {
    if (!isValidId(category)) throw httpError(400, 'Invalid category');
    q.category = { $in: await categoryTree(category) };
  }
  if (brand) q.brand = { $in: String(brand).split(',') };
  if (minPrice || maxPrice) {
    q.price = {};
    if (minPrice) q.price.$gte = Number(minPrice);
    if (maxPrice) q.price.$lte = Number(maxPrice);
  }
  if (minRating) q.ratings = { $gte: Number(minRating) };

  const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, rating: { ratings: -1 }, newest: { createdAt: -1 } };
  const { page, limit, skip } = paginate(req.query, 12, 60);
  const [products, total] = await Promise.all([
    Product.find(q).populate('category', 'name slug').populate(STORE).sort(sorts[sort] || { createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(q),
  ]);
  res.json({ products, page, pages: Math.max(Math.ceil(total / limit), 1), total });
});

exports.brands = asyncHandler(async (req, res) => {
  const brands = await Product.distinct('brand', { isActive: true });
  res.json(brands.filter(Boolean).sort());
});

exports.getOne = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug parent').populate('supplier', 'name').populate('warehouse', 'name').populate(STORE);
  if (!product) throw httpError(404, 'Product not found');
  // record browsing history for recommendations (keep last 30, most recent first)
  if (req.user) {
    await User.updateOne({ _id: req.user._id }, [
      { $set: { viewedProducts: { $slice: [{ $concatArrays: [[product._id], { $filter: { input: { $ifNull: ['$viewedProducts', []] }, cond: { $ne: ['$$this', product._id] } } }] }, 30] } } },
    ]);
  }
  res.json(product);
});

exports.recommendations = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');
  const [related, frequentlyBought] = await Promise.all([recommendation.related(product), recommendation.frequentlyBought(product._id)]);
  res.json({ related, frequentlyBought });
});

exports.recommendedForMe = asyncHandler(async (req, res) => res.json(await recommendation.forUser(req.user._id)));

// Normalise body (multipart sends strings) + uploaded files
const buildData = async (req) => {
  const data = pick(req.body, FIELDS);
  ['price', 'costPrice', 'stock', 'lowStockThreshold'].forEach((k) => {
    if (data[k] !== undefined && data[k] !== '') data[k] = Number(data[k]);
    else delete data[k];
  });
  ['category', 'warehouse', 'supplier', 'expiryDate', 'sku', 'brand'].forEach((k) => {
    if (data[k] === '' || data[k] === null) data[k] = undefined;
  });
  if (data.isActive !== undefined) data.isActive = data.isActive === true || data.isActive === 'true';
  if (typeof data.images === 'string') {
    try { data.images = JSON.parse(data.images); } catch (e) { data.images = [data.images]; }
  }
  if (req.files && req.files.length) {
    const urls = await saveFiles(req.files, req);
    data.images = [...(Array.isArray(data.images) ? data.images : []), ...urls];
  }
  if (Array.isArray(data.images)) data.images = data.images.filter(Boolean);
  ['price', 'costPrice', 'stock', 'lowStockThreshold'].forEach((k) => {
    if (data[k] !== undefined && (Number.isNaN(data[k]) || data[k] < 0)) throw httpError(400, `${k} must be a non-negative number`);
  });
  return data;
};

exports.create = asyncHandler(async (req, res) => {
  const data = await buildData(req);
  if (!data.name || data.price === undefined) throw httpError(400, 'Name and price are required');
  if (req.user.role === ROLES.SELLER) data.seller = req.user._id; // sellers always list under their own store
  if (!data.sku) data.sku = newSku();
  const product = await Product.create(data);
  if (product.stock > 0) {
    await inventory.logMovement({ product: product._id, type: 'in', quantity: product.stock, balanceAfter: product.stock, reason: 'initial_stock', user: req.user._id });
  }
  res.status(201).json(product);
});

exports.update = asyncHandler(async (req, res) => {
  const data = await buildData(req);
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');
  if (req.user.role === ROLES.SELLER && String(product.seller) !== String(req.user._id)) throw httpError(403, 'You can only edit your own products');
  // stock changes through this endpoint are logged as adjustments (audit trail)
  const oldStock = product.stock;
  Object.assign(product, data);
  await product.save();
  if (data.stock !== undefined && data.stock !== oldStock) {
    await inventory.logMovement({ product: product._id, type: 'adjustment', quantity: data.stock - oldStock, balanceAfter: product.stock, reason: 'product_edit', user: req.user._id });
    await inventory.checkLowStock(product);
  }
  res.json(product);
});

exports.remove = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === ROLES.SELLER) filter.seller = req.user._id; // sellers can only delete their own listings
  const product = await Product.findOneAndDelete(filter);
  if (!product) throw httpError(404, 'Product not found');
  res.json({ message: 'Product deleted' });
});
