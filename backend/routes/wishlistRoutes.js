const router = require('express').Router();
const c = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');
const { checkObjectId } = require('../utils/helpers');

router.param('productId', checkObjectId);
router.use(protect);
router.get('/', c.get);
router.post('/:productId', c.toggle);

module.exports = router;
