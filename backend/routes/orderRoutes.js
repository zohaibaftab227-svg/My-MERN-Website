const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');
const { STAFF, ADMIN_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.post('/guest', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many checkout attempts. Please try again later.' },
}), c.createGuest);
router.use(protect);
router.post('/', c.create);
router.get('/my', c.myOrders);
router.get('/', authorize(STAFF), c.list);
router.get('/:id', c.getOne);
router.get('/:id/invoice', c.invoice);
router.put('/:id/status', authorize(ADMIN_ONLY), c.updateStatus);
router.put('/:id/cancel', c.cancel);
router.post('/:id/refund', authorize(ADMIN_ONLY), c.refund);

module.exports = router;
