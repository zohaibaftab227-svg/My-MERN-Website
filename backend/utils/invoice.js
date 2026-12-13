const Counter = require('../models/Counter');

// Atomic sequence per name (and year)
const nextSeq = async (key) => {
  const c = await Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return c.seq;
};

// INV-2026-000123
const generateInvoiceNumber = async () => {
  const year = new Date().getFullYear();
  const seq = await nextSeq(`invoice-${year}`);
  return `INV-${year}-${String(seq).padStart(6, '0')}`;
};

// PO-2026-000012
const generatePONumber = async () => {
  const year = new Date().getFullYear();
  const seq = await nextSeq(`po-${year}`);
  return `PO-${year}-${String(seq).padStart(6, '0')}`;
};

module.exports = { generateInvoiceNumber, generatePONumber };
