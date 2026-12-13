const SELLER_OPENING_FEE = 200;

const getSellerFeeDetails = () => {
  const phone = process.env.APNAMART_SELLER_FEE_JAZZCASH_NUMBER;
  const payeeName = process.env.APNAMART_SELLER_FEE_PAYEE_NAME;
  if (!phone || !payeeName) return null;
  return { amount: SELLER_OPENING_FEE, phone, payeeName, mode: 'manual_sandbox' };
};

module.exports = { SELLER_OPENING_FEE, getSellerFeeDetails };
