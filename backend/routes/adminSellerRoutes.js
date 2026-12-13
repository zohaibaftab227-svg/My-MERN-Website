const router = require('express').Router();
const c = require('../controllers/adminSellerController');
const { protect, authorize } = require('../middleware/auth');
const { SUPERADMIN_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect, authorize(SUPERADMIN_ONLY));
router.get('/', c.list);
router.get('/:id/kyc/:documentType', c.kycDocument);
router.put('/:id/approve', c.approve);
router.put('/:id/status', c.setStatus);

module.exports = router;
