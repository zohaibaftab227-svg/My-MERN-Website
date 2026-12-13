const PaymentMethod = require('../models/PaymentMethod');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { luhnValid, cardBrand } = require('../utils/tracking');

const MOBILE_RE = /^(03\d{9}|\+923\d{9}|923\d{9})$/;
const IBAN_RE = /^PK\d{2}[A-Z0-9]{4}\d{16}$/;

// Never send full account numbers back to the browser
const present = (pm) => {
  const num = pm.accountNumber || '';
  let masked;
  if (pm.kind === 'card') masked = `•••• •••• •••• ${pm.last4}`;
  else if (pm.kind === 'bank') masked = `${num.slice(0, 4)} •••• ${num.slice(-4)}`;
  else masked = `${num.slice(0, 4)} ••• ••${num.slice(-2)}`;
  return { _id: pm._id, kind: pm.kind, label: pm.label, accountTitle: pm.accountTitle, bankName: pm.bankName, brand: pm.brand, last4: pm.last4, expiry: pm.expiry, isDefault: pm.isDefault, masked, createdAt: pm.createdAt };
};
exports.present = present;

const allowedKinds = (role) => (role === 'seller' ? ['jazzcash', 'easypaisa', 'bank'] : ['card']);

exports.list = asyncHandler(async (req, res) => {
  const list = await PaymentMethod.find({ owner: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json(list.map(present));
});

exports.create = asyncHandler(async (req, res) => {
  const { kind, accountTitle, bankName } = req.body;
  if (!allowedKinds(req.user.role).includes(kind)) {
    throw httpError(400, req.user.role === 'seller' ? 'Sellers can add JazzCash, Easypaisa or bank accounts' : 'You can add debit/credit cards');
  }
  if (!accountTitle || String(accountTitle).trim().length < 3) throw httpError(400, kind === 'card' ? 'Card holder name is required' : 'Account title is required');
  const data = { owner: req.user._id, kind, accountTitle: String(accountTitle).trim() };

  if (kind === 'card') {
    const digits = String(req.body.cardNumber || '').replace(/\D/g, '');
    if (!luhnValid(digits)) throw httpError(400, 'Card number is not valid');
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(req.body.expiry || ''));
    if (!m) throw httpError(400, 'Expiry must be MM/YY');
    const expires = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59, 59);
    if (expires < new Date()) throw httpError(400, 'This card has expired');
    // only brand + last 4 digits + expiry are stored (never the full number or CVC)
    Object.assign(data, { brand: cardBrand(digits), last4: digits.slice(-4), expiry: req.body.expiry, label: `${cardBrand(digits)} ending ${digits.slice(-4)}` });
  } else if (kind === 'bank') {
    const iban = String(req.body.accountNumber || '').replace(/\s/g, '').toUpperCase();
    if (!bankName) throw httpError(400, 'Bank name is required');
    if (!IBAN_RE.test(iban)) throw httpError(400, 'Enter a valid Pakistani IBAN (24 characters, starts with PK)');
    Object.assign(data, { bankName, accountNumber: iban, last4: iban.slice(-4), label: `${bankName} ${iban.slice(-4)}` });
  } else {
    const mobile = String(req.body.accountNumber || '').replace(/[\s-]/g, '');
    if (!MOBILE_RE.test(mobile)) throw httpError(400, 'Enter a valid mobile account number like 03001234567');
    const name = kind === 'jazzcash' ? 'JazzCash' : 'Easypaisa';
    Object.assign(data, { accountNumber: mobile, last4: mobile.slice(-4), label: `${name} ${mobile.slice(-4)}` });
  }

  data.isDefault = (await PaymentMethod.countDocuments({ owner: req.user._id })) === 0;
  res.status(201).json(present(await PaymentMethod.create(data)));
});

exports.setDefault = asyncHandler(async (req, res) => {
  const pm = await PaymentMethod.findOne({ _id: req.params.id, owner: req.user._id });
  if (!pm) throw httpError(404, 'Payment method not found');
  await PaymentMethod.updateMany({ owner: req.user._id }, { isDefault: false });
  pm.isDefault = true;
  await pm.save();
  res.json(present(pm));
});

exports.remove = asyncHandler(async (req, res) => {
  const pm = await PaymentMethod.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!pm) throw httpError(404, 'Payment method not found');
  if (pm.isDefault) {
    const next = await PaymentMethod.findOne({ owner: req.user._id });
    if (next) { next.isDefault = true; await next.save(); }
  }
  res.json({ message: 'Payment method removed' });
});
