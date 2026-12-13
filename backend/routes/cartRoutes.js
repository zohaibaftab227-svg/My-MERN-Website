const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect } = require('../middleware/auth');
const { checkObjectId } = require('../utils/helpers');

router.param('productId', checkObjectId);
router.use(protect);
router.get('/', c.get);
router.post('/', c.add);
router.delete('/', c.clear);
router.put('/:productId', c.update);
router.delete('/:productId', c.removeItem);

module.exports = router;
