const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');
const { ADMIN_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.post('/validate', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many coupon checks. Please try again later.' },
}), c.validate);
router.use(protect, authorize(ADMIN_ONLY));
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;
