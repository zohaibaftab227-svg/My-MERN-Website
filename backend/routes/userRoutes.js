const router = require('express').Router();
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { ADMIN_ONLY } = require('../utils/roles');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect);
router.get('/', authorize(ADMIN_ONLY), c.list);
router.put('/:id/role', authorize('superadmin'), c.setRole);
router.put('/:id/status', authorize(ADMIN_ONLY), c.setStatus);
router.delete('/:id', authorize('superadmin'), c.remove);

module.exports = router;
