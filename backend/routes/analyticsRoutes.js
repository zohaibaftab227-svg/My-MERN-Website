const router = require('express').Router();
const c = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');
const { ADMIN_ONLY, INV_ONLY } = require('../utils/roles');

router.use(protect);
// inventory managers may only read slow-moving products
router.get('/slow-moving', authorize(INV_ONLY), c.slowMoving);
router.use(authorize(ADMIN_ONLY));
router.get('/dashboard', c.dashboard);
router.get('/sales', c.sales);
router.get('/profitable', c.profitable);
router.get('/comparison', c.comparison);

module.exports = router;
