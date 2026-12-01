const express = require('express');
const {
  listUsers,
  getUserById,
  updateUser,
  getSystemStats,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { updateUserSchema } = require('../validators/userValidator');

const router = express.Router();

router.use(protect);

router.get('/stats/overview', authorizeRoles('admin'), getSystemStats);
router.get('/', authorizeRoles('admin', 'caretaker'), listUsers);
router.get('/:id', getUserById);
router.patch('/:id', validate(updateUserSchema), updateUser);

module.exports = router;
