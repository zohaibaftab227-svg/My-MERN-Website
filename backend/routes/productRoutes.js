const router = require('express').Router();
const c = require('../controllers/productController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { activeSeller } = require('../middleware/seller');
const { ADMIN_ONLY, PRODUCT_WRITERS } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);

const requireApprovedSeller = (req, res, next) => (
  req.user.role === 'seller' ? activeSeller(req, res, next) : next()
);

router.get('/', c.list);
router.get('/brands', c.brands);
router.get('/recommended/me', protect, c.recommendedForMe);
router.get('/:id/recommendations', c.recommendations);
router.get('/:id', optionalAuth, c.getOne);

router.post('/', protect, authorize(PRODUCT_WRITERS), requireApprovedSeller, upload.array('images', 6), c.create);
router.put('/:id', protect, authorize(PRODUCT_WRITERS), requireApprovedSeller, upload.array('images', 6), c.update);
router.delete('/:id', protect, authorize([...ADMIN_ONLY, 'seller']), requireApprovedSeller, c.remove);

module.exports = router;
