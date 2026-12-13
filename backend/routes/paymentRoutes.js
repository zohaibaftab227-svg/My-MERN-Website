const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const { ADMIN_ONLY } = require('../utils/roles');

router.post('/verify-guest', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many payment attempts. Please try again later.' },
}), c.verifyGuest);
router.use(protect);
router.post('/create-intent', c.createIntent);
router.post('/verify', c.verify);
router.get('/', authorize(ADMIN_ONLY), c.list);

module.exports = router;
