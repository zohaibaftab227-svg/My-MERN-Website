const router = require('express').Router();
const c = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');
const { ADMIN_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.get('/', c.list);
router.post('/', protect, authorize(ADMIN_ONLY), c.create);
router.put('/:id', protect, authorize(ADMIN_ONLY), c.update);
router.delete('/:id', protect, authorize(ADMIN_ONLY), c.remove);

module.exports = router;
