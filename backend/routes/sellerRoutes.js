const router = require('express').Router();
const c = require('../controllers/sellerController');
const { protect, authorize } = require('../middleware/auth');
const { activeSeller } = require('../middleware/seller');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect, authorize('seller'), activeSeller);

router.get('/profile', c.getProfile);
router.put('/profile', c.updateProfile);
router.get('/dashboard', c.dashboard);

router.get('/products', c.products);
router.get('/inventory', c.products);
router.post('/inventory/adjust', c.adjustStock);
router.get('/inventory/logs', c.inventoryLogs);
router.get('/inventory/low-stock', c.lowStock);
router.get('/inventory/predictions', c.predictions);

router.get('/orders', c.orders);
router.put('/orders/:id/status', c.orderStatus);
router.put('/orders/:id/cancel', c.cancelOrder);

router.get('/wallet', c.wallet);
router.post('/wallet/withdraw', c.withdraw);

module.exports = router;
