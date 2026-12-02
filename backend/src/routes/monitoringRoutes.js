const express = require('express');
const {
  createMonitoringEvent,
  listMonitoringEvents,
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

module.exports = router;
