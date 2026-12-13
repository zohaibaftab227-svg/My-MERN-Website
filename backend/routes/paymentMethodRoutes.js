const router = require('express').Router();
const c = require('../controllers/paymentMethodController');
const { protect } = require('../middleware/auth');
const { checkObjectId } = require('../utils/helpers');

router.param('id', checkObjectId);
router.use(protect);
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id/default', c.setDefault);
router.delete('/:id', c.remove);

module.exports = router;
