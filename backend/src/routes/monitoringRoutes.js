const express = require('express');
const {
  createMonitoringEvent,
  listMonitoringEvents,
  getMonitoringSummary,
} = require('../controllers/monitoringController');
const { protect, protectAiOrUser } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { createMonitoringEventSchema } = require('../validators/monitoringValidator');

const router = express.Router();

router.post(
  '/events',
  protectAiOrUser,
  authorizeRoles('admin'),
  validate(createMonitoringEventSchema),
  createMonitoringEvent
);
router.get('/events', protect, listMonitoringEvents);
router.get('/summary', protect, getMonitoringSummary);

module.exports = router;
