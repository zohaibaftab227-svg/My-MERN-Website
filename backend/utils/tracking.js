const crypto = require('crypto');

// Readable ApnaMart tracking ID, e.g. AM-7K3F9Q2XPT (no 0/O/1/I to avoid confusion)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateTrackingId = () => {
  const bytes = crypto.randomBytes(10);
  let out = '';
  for (let i = 0; i < 10; i += 1) out += ALPHABET[bytes[i] % ALPHABET.length];
  return `AM-${out}`;
};

// Luhn check for card numbers
const luhnValid = (num) => {
  const digits = String(num).replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    alt = !alt;
  }
  return sum % 10 === 0;
};

const cardBrand = (num) => {
  const d = String(num).replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^(60|65)/.test(d)) return 'UnionPay/PayPak';
  return 'Card';
};

module.exports = { generateTrackingId, luhnValid, cardBrand };
