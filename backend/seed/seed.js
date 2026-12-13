// Run with: npm run seed  (clears the database and inserts ApnaMart demo data, all prices in PKR)
require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Warehouse = require('../models/Warehouse');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const InventoryLog = require('../models/InventoryLog');
const PurchaseOrder = require('../models/PurchaseOrder');
const Counter = require('../models/Counter');
const Notification = require('../models/Notification');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const PaymentMethod = require('../models/PaymentMethod');
const WalletTransaction = require('../models/WalletTransaction');
const { generateTrackingId } = require('../utils/tracking');
const { FREE_SHIPPING_OVER, SHIPPING_FEE, DEFAULT_COMMISSION } = require('../utils/constants');

const SEED_PASSWORD_KEYS = [
  'SUPERADMIN', 'ADMIN', 'MANAGER', 'SELLER', 'SELLER2', 'SELLER3',
  'CUSTOMER', 'CUSTOMER_SARA', 'CUSTOMER_AHMED', 'CUSTOMER_FATIMA', 'CUSTOMER_USMAN', 'CUSTOMER_HINA',
];
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const daysAgo = (d) => new Date(Date.now() - d * 24 * 3600 * 1000);
const r2 = (n) => Math.round(n * 100) / 100;
const img = (seed) => [`https://picsum.photos/seed/${seed}/600/600`, `https://picsum.photos/seed/${seed}b/600/600`];

(async () => {
  const seedPasswords = Object.fromEntries(SEED_PASSWORD_KEYS.map((key) => {
    const password = process.env[`SEED_${key}_PASSWORD`];
    if (!password || password.length < 12) throw new Error(`Set a unique SEED_${key}_PASSWORD of at least 12 characters in backend/.env`);
    return [key, password];
  }));
  if (new Set(Object.values(seedPasswords)).size !== SEED_PASSWORD_KEYS.length) {
    throw new Error('Each seeded account must have a different password');
  }

  await connectDB();
  await Promise.all([User, Category, Product, Supplier, Warehouse, Coupon, Order, Payment, Review, InventoryLog, PurchaseOrder, Counter, Notification, Cart, Wishlist, PaymentMethod, WalletTransaction].map((m) => m.deleteMany({})));

  // ---- users: each seeded account uses its own private password from .env ----
  const mk = (name, email, role, passwordKey, extra = {}) => User.create({ name, email, password: seedPasswords[passwordKey], role, phone: '03001234567', address: 'Lahore, Pakistan', ...extra });
  await mk('Super Admin', 'superadmin@apnamart.com', 'superadmin', 'SUPERADMIN');
  const admin = await mk('ApnaMart Admin', 'admin@apnamart.com', 'admin', 'ADMIN');
  const manager = await mk('Inventory Manager', 'manager@apnamart.com', 'inventory_manager', 'MANAGER');
  const sellerDefs = [
    ['Bilal Ahmed', 'seller@apnamart.com', 'Al-Noor Electronics', 'Lahore', 'Trusted electronics and mobile accessories seller since 2018.', 'SELLER'],
    ['Mehwish Ali', 'seller2@apnamart.com', 'Bazaar Fashion House', 'Karachi', 'Latest fashion for men and women, direct from our workshop.', 'SELLER2'],
    ['Imran Shah', 'seller3@apnamart.com', 'Ghar Ka Saman', 'Islamabad', 'Home, kitchen, grocery and books at honest prices.', 'SELLER3'],
  ];
  const sellers = [];
  for (const [name, email, storeName, city, description, passwordKey] of sellerDefs) {
    sellers.push(await mk(name, email, 'seller', passwordKey, { sellerProfile: { storeName, city, description, phone: '03211234567', address: `${city}, Pakistan`, status: 'active', feeStatus: 'paid', commissionRate: DEFAULT_COMMISSION } }));
  }
  const customer = await mk('Ali Raza', 'customer@apnamart.com', 'customer', 'CUSTOMER');
  const customers = [customer];
  const otherCustomers = [
    ['Sara Khan', 'CUSTOMER_SARA'],
    ['Ahmed Hassan', 'CUSTOMER_AHMED'],
    ['Fatima Noor', 'CUSTOMER_FATIMA'],
    ['Usman Tariq', 'CUSTOMER_USMAN'],
    ['Hina Malik', 'CUSTOMER_HINA'],
  ];
  for (const [name, passwordKey] of otherCustomers) customers.push(await mk(name, `${name.split(' ')[0].toLowerCase()}@example.com`, 'customer', passwordKey));

  // ---- categories ----
  const cat = {};
  const addCat = async (key, name, parent) => { cat[key] = await Category.create({ name, parent: parent ? cat[parent]._id : null }); };
  await addCat('electronics', 'Electronics');
  await addCat('phones', 'Mobile Phones', 'electronics');
  await addCat('laptops', 'Laptops', 'electronics');
  await addCat('audio', 'Audio', 'electronics');
  await addCat('fashion', 'Fashion');
  await addCat('men', "Men's Wear", 'fashion');
  await addCat('women', "Women's Wear", 'fashion');
  await addCat('shoes', 'Shoes', 'fashion');
  await addCat('home', 'Home & Kitchen');
  await addCat('grocery', 'Grocery');
  await addCat('books', 'Books');

  // platform level helpers for admin / inventory pages
  await Warehouse.create([{ name: 'Lahore Fulfilment Centre', location: 'Lahore', capacity: 8000 }, { name: 'Karachi Hub', location: 'Karachi', capacity: 5000 }]);
  await Supplier.create({ name: 'National Wholesale Traders', contactPerson: 'Kamran Butt', email: 'sales@nwt.example', phone: '04235001122', company: 'NWT', address: 'Lahore' });

  // ---- products: [name, category, brand, price PKR, cost PKR, stock, low-stock threshold, seller index, extra] ----
  const defs = [
    ['Infinix Hot 40 Pro 8/256GB', 'phones', 'Infinix', 41999, 36500, 45, 8, 0],
    ['Samsung Galaxy A15 6/128GB', 'phones', 'Samsung', 49999, 43800, 30, 8, 0],
    ['Tecno Spark 20 Pro', 'phones', 'Tecno', 38999, 33000, 6, 8, 0],
    ['HP 250 G9 Core i5 Laptop', 'laptops', 'HP', 139999, 124000, 14, 4, 0],
    ['Dell Inspiron 15 Core i7', 'laptops', 'Dell', 214999, 195000, 8, 3, 0],
    ['Haylou Wireless Earbuds', 'audio', 'Haylou', 4999, 3100, 120, 20, 0],
    ['Anker Soundcore Speaker', 'audio', 'Anker', 8999, 6400, 60, 10, 0],
    ['Audionic Airbuds Pro', 'audio', 'Audionic', 3499, 2200, 0, 15, 0],
    ['Cotton Crew Neck T-Shirt', 'men', 'Bazaar', 1299, 650, 250, 30, 1],
    ['Slim Fit Denim Jeans', 'men', 'Bazaar', 3499, 1900, 130, 20, 1],
    ['Formal Dress Shirt', 'men', 'Bazaar', 2799, 1500, 90, 15, 1],
    ['Embroidered Lawn 3-Piece Suit', 'women', 'Bazaar', 5499, 3200, 75, 12, 1],
    ['Chiffon Printed Dupatta', 'women', 'Bazaar', 1899, 900, 9, 12, 1],
    ['Winter Khaddar Shawl', 'women', 'Bazaar', 2999, 1700, 55, 10, 1],
    ['Sports Running Shoes', 'shoes', 'Stride', 6999, 4200, 65, 10, 1],
    ['Peshawari Leather Chappal', 'shoes', 'Stride', 4499, 2600, 40, 8, 1],
    ['Non-Stick Cookware 7-Piece Set', 'home', 'HomeChef', 9999, 6500, 38, 8, 2],
    ['Electric Kettle 1.7L', 'home', 'Philips', 5499, 3900, 52, 8, 2],
    ['Cotton Bedsheet Set (King)', 'home', 'Interwood', 4299, 2400, 44, 10, 2],
    ['Super Kernel Basmati Rice 5kg', 'grocery', 'Guard', 2199, 1700, 300, 50, 2, { expiry: 240 }],
    ['Desi Ghee 1kg', 'grocery', 'Dalda', 2399, 1900, 100, 25, 2, { expiry: 25 }],
    ['Fresh Milk Pack (12 x 1L)', 'grocery', 'Olpers', 2799, 2300, 48, 20, 2, { expiry: 10 }],
    ['JavaScript: The Complete Guide', 'books', 'TechPress', 3999, 2200, 70, 10, 2],
    ['Data Structures & Algorithms', 'books', 'TechPress', 4499, 2500, 65, 10, 2],
  ];
  const products = [];
  for (let i = 0; i < defs.length; i += 1) {
    const [name, c, brand, price, costPrice, stock, lowStockThreshold, si, extra] = defs[i];
    const sku = `AM-${String(i + 1).padStart(5, '0')}`;
    products.push(await Product.create({
      name, category: cat[c]._id, brand, price, costPrice, stock, lowStockThreshold, seller: sellers[si]._id, sku,
      description: `${name} by ${brand}. Genuine product sold by ${sellers[si].sellerProfile.storeName} with fast delivery across Pakistan and cash on delivery.`,
      images: img(sku),
      expiryDate: extra && extra.expiry ? daysAgo(-extra.expiry) : undefined,
    }));
  }
  for (const p of products) {
    await InventoryLog.create({ product: p._id, type: 'in', quantity: p.stock, balanceAfter: p.stock, reason: 'initial_stock', user: p.seller, createdAt: daysAgo(100) });
  }

  // ---- coupons ----
  await Coupon.create([
    { code: 'WELCOME10', type: 'percent', value: 10, minOrderAmount: 2000, maxDiscount: 1500 },
    { code: 'SAVE500', type: 'fixed', value: 500, minOrderAmount: 5000 },
    { code: 'EXPIRED5', type: 'percent', value: 5, expiresAt: daysAgo(10) },
  ]);

  // ---- payment methods for demos ----
  await PaymentMethod.create({ owner: customer._id, kind: 'card', label: 'Visa ending 4242', accountTitle: 'ALI RAZA', brand: 'Visa', last4: '4242', expiry: '12/30', isDefault: true });
  await PaymentMethod.create([
    { owner: sellers[0]._id, kind: 'jazzcash', label: 'JazzCash 4567', accountTitle: 'Bilal Ahmed', accountNumber: '03001234567', last4: '4567', isDefault: true },
    { owner: sellers[1]._id, kind: 'easypaisa', label: 'Easypaisa 8899', accountTitle: 'Mehwish Ali', accountNumber: '03458899', last4: '8899', isDefault: true },
    { owner: sellers[2]._id, kind: 'bank', label: 'Meezan Bank 7788', accountTitle: 'Imran Shah', bankName: 'Meezan Bank', accountNumber: 'PK36MEZN0000010000007788', last4: '7788', isDefault: true },
  ]);
  // fix the demo Easypaisa number to a valid 11 digit number
  await PaymentMethod.updateOne({ owner: sellers[1]._id }, { accountNumber: '03458899123', last4: '9123', label: 'Easypaisa 9123' });

  // ---- historical orders (one order per seller, each with its own tracking ID) ----
  const fast = [0, 5, 6, 8, 14, 19, 17]; // faster sellers
  const wallet = new Map(sellers.map((s) => [String(s._id), 0]));
  const sellerById = new Map(sellers.map((s) => [String(s._id), s]));
  let invNo = 0;
  for (let n = 0; n < 100; n += 1) {
    const age = n < 35 ? rnd(0, 29) : rnd(30, 180);
    const user = customers[rnd(0, customers.length - 1)];
    const picks = new Map();
    for (let k = 0; k < rnd(1, 3); k += 1) {
      const idx = Math.random() < 0.55 ? fast[rnd(0, fast.length - 1)] : rnd(0, products.length - 1);
      picks.set(idx, rnd(1, 2));
    }
    const bySeller = new Map();
    for (const [idx, qty] of picks) {
      const p = products[idx];
      const key = String(p.seller);
      if (!bySeller.has(key)) bySeller.set(key, []);
      bySeller.get(key).push({ product: p._id, name: p.name, image: p.images[0], price: p.price, costPrice: p.costPrice, quantity: qty });
    }
    const orderGroup = crypto.randomBytes(6).toString('hex');
    const method = Math.random() < 0.55 ? 'card' : 'cod';
    for (const [sellerId, lines] of bySeller) {
      const itemsPrice = lines.reduce((s, l) => s + l.price * l.quantity, 0);
      const shippingPrice = itemsPrice >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
      const totalPrice = itemsPrice + shippingPrice;
      const status = age > 14 ? (Math.random() < 0.07 ? 'cancelled' : 'delivered') : ['delivered', 'delivered', 'shipped', 'processing', 'confirmed', 'pending'][rnd(0, 5)];
      const date = daysAgo(age);
      const paid = status !== 'cancelled' && (method === 'card' ? status !== 'pending' : status === 'delivered');
      const credited = paid;
      const commission = credited ? r2(itemsPrice * DEFAULT_COMMISSION / 100) : 0;
      const earning = credited ? r2(totalPrice - commission) : 0;
      const hist = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
      const upto = hist.indexOf(status);
      const order = await Order.create({
        user: user._id, seller: sellerId, orderGroup, trackingId: generateTrackingId(), items: lines,
        shippingAddress: { fullName: user.name, phone: '03001234567', address: 'House 12, Street 4, Gulberg', city: 'Lahore', postalCode: '54000', country: 'Pakistan' },
        paymentMethod: method, paymentStatus: status === 'cancelled' ? 'pending' : paid ? 'paid' : 'pending',
        itemsPrice, discount: 0, shippingPrice, totalPrice, status,
        statusHistory: status === 'cancelled' ? [{ status: 'pending', date }, { status: 'cancelled', date }] : hist.slice(0, upto + 1).map((s, i) => ({ status: s, date: new Date(date.getTime() + i * 6 * 3600 * 1000) })),
        invoiceNumber: status !== 'pending' && status !== 'cancelled' ? `INV-${date.getFullYear()}-${String(++invNo).padStart(6, '0')}` : undefined,
        stockRestored: status === 'cancelled',
        trackingNumber: ['shipped', 'delivered'].includes(status) ? `TCS${rnd(100000000, 999999999)}` : undefined,
        courier: ['shipped', 'delivered'].includes(status) ? 'TCS' : undefined,
        sellerCredited: credited, commission, sellerEarning: earning,
        createdAt: date, updatedAt: date,
      });
      if (method === 'card' && paid) {
        await Payment.create({ order: order._id, user: user._id, seller: sellerId, amount: totalPrice, method: 'card', status: 'paid', transactionId: `txn_seed_${n}_${sellerId.slice(-4)}`, cardLast4: '4242', cardBrand: 'Visa', createdAt: date });
      }
      if (credited) {
        wallet.set(sellerId, r2(wallet.get(sellerId) + earning));
        await WalletTransaction.create({ seller: sellerId, type: 'sale', amount: earning, balanceAfter: wallet.get(sellerId), order: order._id, description: `Sale ${order.trackingId} (ApnaMart fee ${DEFAULT_COMMISSION}%)`, createdAt: date });
      }
      if (status !== 'cancelled') {
        for (const l of lines) {
          await Product.updateOne({ _id: l.product }, { $inc: { soldCount: l.quantity } });
          await InventoryLog.create({ product: l.product, type: 'out', quantity: -l.quantity, reason: 'order', reference: String(order._id), user: user._id, createdAt: date });
        }
      }
    }
  }
  await Counter.create({ key: `invoice-${new Date().getFullYear()}`, seq: invNo });

  // ---- payouts: each seller withdrew part of their balance ----
  for (const s of sellers) {
    const key = String(s._id);
    const balance = wallet.get(key);
    const payout = Math.floor((balance * 0.6) / 100) * 100;
    const pm = await PaymentMethod.findOne({ owner: s._id });
    if (payout >= 500) {
      wallet.set(key, r2(balance - payout));
      const num = pm.accountNumber;
      await WalletTransaction.create({ seller: s._id, type: 'payout', amount: -payout, balanceAfter: wallet.get(key), description: `Withdrawal to ${pm.label}`, method: { kind: pm.kind, label: pm.label, accountTitle: pm.accountTitle, masked: `${num.slice(0, 4)} ••• ••${num.slice(-2)}` }, reference: `PAY${rnd(100000000, 999999999)}`, status: 'completed', createdAt: daysAgo(3) });
    }
    await User.updateOne({ _id: s._id }, { walletBalance: wallet.get(key) });
  }

  // ---- reviews ----
  for (const p of products.slice(0, 16)) {
    for (const u of customers.slice(0, rnd(2, 4))) {
      await Review.create({ product: p._id, user: u._id, rating: rnd(3, 5), comment: ['Bohat acha product hai!', 'Value for money.', 'Fast delivery, would buy again.', 'Bilkul waisa hi jaisa dikhaya tha.'][rnd(0, 3)] });
    }
    const rs = await Review.find({ product: p._id });
    await Product.updateOne({ _id: p._id }, { ratings: Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10, numReviews: rs.length });
  }

  await Notification.create([
    { user: sellers[0]._id, title: `Out of stock: ${products[7].name}`, message: 'Suggested reorder quantity: 45.', type: 'out_of_stock', link: '/seller/inventory' },
    { user: sellers[0]._id, title: `Low stock: ${products[2].name}`, message: 'Only 6 left (minimum 8).', type: 'low_stock', link: '/seller/inventory' },
    { role: 'admin', title: 'Welcome to ApnaMart', message: 'Demo data has been loaded.', type: 'info' },
  ]);

  console.log('\nSeed complete. Demo account passwords are configured privately in backend/.env.');
  [admin, manager, ...sellers, ...customers].forEach((u) => console.log(`  ${u.role.padEnd(18)} ${u.email}`));
  console.log('Coupons: WELCOME10, SAVE500');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
