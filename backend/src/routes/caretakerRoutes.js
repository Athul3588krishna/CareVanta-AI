const express = require('express');
const {
  listCaretakers,
  getCaretakerById,
  upsertCaretakerProfile,
  updateAvailability,
  getAssignedUsers,
} = require('../controllers/caretakerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const {
  upsertCaretakerSchema,
  updateAvailabilitySchema,
} = require('../validators/caretakerValidator');

const router = express.Router();

router.use(protect);

router.get('/me/assigned-users', authorizeRoles('caretaker'), getAssignedUsers);
router.put(
  '/profile',
  authorizeRoles('caretaker', 'admin'),
  validate(upsertCaretakerSchema),
  upsertCaretakerProfile
);
router.patch(
  '/availability',
  authorizeRoles('caretaker'),
  validate(updateAvailabilitySchema),
  updateAvailability
);
router.get('/', listCaretakers);
router.get('/:id', getCaretakerById);

module.exports = router;
