const router = require('express').Router();
const c = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.param('productId', checkObjectId);
router.get('/product/:productId', c.forProduct);
router.post('/', protect, c.create);
router.delete('/:id', protect, c.remove);

module.exports = router;
