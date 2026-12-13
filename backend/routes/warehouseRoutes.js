const router = require('express').Router();
const c = require('../controllers/warehouseController');
const { protect, authorize } = require('../middleware/auth');
const { INV_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect, authorize(INV_ONLY));
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;
