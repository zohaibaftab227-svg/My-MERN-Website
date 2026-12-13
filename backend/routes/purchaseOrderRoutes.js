const router = require('express').Router();
const c = require('../controllers/purchaseOrderController');
const { protect, authorize } = require('../middleware/auth');
const { INV_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect, authorize(INV_ONLY));
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id/receive', c.receive);
router.put('/:id/cancel', c.cancel);

module.exports = router;
