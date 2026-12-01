const express = require('express');
const {
  createAssignment,
  listAssignments,
  updateAssignmentStatus,
} = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const {
  createAssignmentSchema,
  updateAssignmentStatusSchema,
} = require('../validators/assignmentValidator');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorizeRoles('user', 'admin'),
  validate(createAssignmentSchema),
  createAssignment
);
router.get('/', listAssignments);
router.patch('/:id/status', validate(updateAssignmentStatusSchema), updateAssignmentStatus);

module.exports = router;
