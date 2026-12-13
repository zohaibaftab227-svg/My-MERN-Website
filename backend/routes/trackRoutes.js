const router = require('express').Router();
const c = require('../controllers/trackController');

router.get('/track/:trackingId', c.track);
router.get('/stores/:id', c.store);

module.exports = router;
