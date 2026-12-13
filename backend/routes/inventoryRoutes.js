const router = require('express').Router();
const c = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/auth');
const { INV_ONLY } = require('../utils/roles');

router.use(protect, authorize(INV_ONLY));
router.get('/', c.overview);
router.get('/logs', c.logs);
router.post('/adjust', c.adjust);
router.get('/low-stock', c.lowStock);
router.get('/expiring', c.expiring);
router.get('/movement-report', c.movementReport);
router.get('/predictions', c.predictions);

module.exports = router;
