const router = require('express').Router();
const c = require('../controllers/supplierController');
const { protect, authorize } = require('../middleware/auth');
const { INV_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect, authorize(INV_ONLY));
router.get('/reports/stock', c.stockReport);
router.get('/', c.list);
router.post('/', c.create);
router.get('/:id/history', c.history);
router.post('/:id/payments', c.addPayment);
router.get('/:id', c.getOne);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;
