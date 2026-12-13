const router = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const kycUpload = require('../middleware/kycUpload');

router.post('/register', c.register);
router.get('/seller-fee', c.sellerFeeDetails);
router.post('/register-seller', kycUpload.fields([
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
]), c.registerSeller);
router.post('/login', c.login);
router.get('/me', protect, c.me);
router.put('/profile', protect, c.updateProfile);
router.put('/password', protect, c.changePassword);

module.exports = router;
