const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const generateToken = require('../utils/generateToken');
const { notifyRoles } = require('../services/notificationService');
const { getSellerFeeDetails } = require('../config/business');
const { saveKycDocuments, removeKycDocuments } = require('../services/kycService');
const { disconnectUserSockets } = require('../socket');
const isStrongPassword = require('../utils/isStrongPassword');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userView = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone, address: u.address, ...(u.role === 'seller' ? { storeName: u.sellerProfile?.storeName, sellerStatus: u.sellerProfile?.status, sellerFeeStatus: u.sellerProfile?.feeStatus } : {}) });
const payload = (u) => ({ token: generateToken(u._id, u.tokenVersion || 0), user: userView(u) });

exports.sellerFeeDetails = asyncHandler(async (req, res) => {
  const details = getSellerFeeDetails();
  if (!details) throw httpError(503, 'Seller fee payment details are not configured');
  res.json(details);
});

exports.register = asyncHandler(async (req, res) => {
  throw httpError(410, 'Customer account creation is disabled. You can place an order as a guest.');
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid email or password');
  if (!user.isActive) throw httpError(403, 'Your account has been deactivated');
  res.json(payload(user));
});

// Open a seller account (store) on ApnaMart
exports.registerSeller = asyncHandler(async (req, res) => {
  const { name, email, password, storeName, phone, city, address, description, feePaymentReference } = req.body;
  const feeReference = String(feePaymentReference || '').trim();
  if (!name || !email || !password || !storeName || !phone || !city || !feeReference) throw httpError(400, 'Name, email, password, store name, phone, city and JazzCash transaction reference are required');
  if (!EMAIL_RE.test(email)) throw httpError(400, 'Please enter a valid email');
  if (String(password).length < 12) throw httpError(400, 'Password must be at least 12 characters');
  if (String(storeName).trim().length < 3) throw httpError(400, 'Store name must be at least 3 characters');
  if (!/^(03\d{9}|\+923\d{9})$/.test(String(phone).replace(/[\s-]/g, ''))) throw httpError(400, 'Enter a valid Pakistani mobile number like 03001234567');
  if (feeReference.length > 100) throw httpError(400, 'JazzCash transaction reference must be 100 characters or fewer');
  if (await User.findOne({ email: String(email).toLowerCase() })) throw httpError(400, 'Email is already registered');

  const feeDetails = getSellerFeeDetails();
  if (!feeDetails) throw httpError(503, 'Seller fee payment details are not configured');
  const kycDocuments = await saveKycDocuments(req.files || {});
  let user;
  try {
    user = await User.create({
      name, email, password, role: 'seller', phone, address,
      sellerProfile: {
        storeName: String(storeName).trim(),
        description,
        phone,
        city,
        address,
        status: 'pending_review',
        feeStatus: 'pending',
        feePaymentReference: feeReference,
        commissionRate: 0,
        kycDocuments,
      },
    });
  } catch (error) {
    try {
      await removeKycDocuments(kycDocuments);
    } catch (cleanupError) {
      console.error('Could not remove KYC files after seller registration failed:', cleanupError.message);
    }
    throw error;
  }
  await notifyRoles(['admin', 'superadmin'], { title: 'New seller joined', message: `${user.sellerProfile.storeName} (${user.email}) opened a seller account.`, type: 'new_seller', link: '/admin/sellers' });
  res.status(201).json(payload(user));
});

exports.me = asyncHandler(async (req, res) => res.json(userView(req.user)));

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (address !== undefined) req.user.address = address;
  await req.user.save();
  res.json(userView(req.user));
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword || !confirmPassword) throw httpError(400, 'Current password, new password and confirmation are required');
  if (newPassword !== confirmPassword) throw httpError(400, 'New passwords do not match');
  const password = String(newPassword);
  if (!isStrongPassword(password)) {
    throw httpError(400, 'New password must be 12 or more characters, no more than 72 UTF-8 bytes, and use at least 3 character types');
  }
  if (password === currentPassword) throw httpError(400, 'Choose a password different from your current password');

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.matchPassword(currentPassword))) throw httpError(400, 'Current password is incorrect');
  user.password = password;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  disconnectUserSockets(user._id);
  res.json({
    message: 'Password changed. Other active sessions have been signed out.',
    token: generateToken(user._id, user.tokenVersion),
  });
});
