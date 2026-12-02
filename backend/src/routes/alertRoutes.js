const express = require('express');
const {
  createAlert,
  listAlerts,
  updateAlertStatus,
} = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const {
  createAlertSchema,
  updateAlertStatusSchema,
} = require('../validators/alertValidator');

const router = express.Router();

router.use(protect);

router.post('/', validate(createAlertSchema), createAlert);
router.get('/', listAlerts);
router.patch('/:id/status', validate(updateAlertStatusSchema), updateAlertStatus);

module.exports = router;
