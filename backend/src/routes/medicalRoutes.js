const express = require('express');
const {
  createMedicalRecord,
  getMedicalRecordsByUser,
  updateMedicalRecord,
} = require('../controllers/medicalController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
} = require('../validators/medicalValidator');

const router = express.Router();

router.use(protect);

router.post('/', validate(createMedicalRecordSchema), createMedicalRecord);
router.get('/:userId', getMedicalRecordsByUser);
router.patch('/:recordId', validate(updateMedicalRecordSchema), updateMedicalRecord);

module.exports = router;
