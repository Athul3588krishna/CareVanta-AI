const MedicalRecord = require('../models/MedicalRecord');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { isCaretakerAssignedToUser } = require('../services/accessService');

const ensureMedicalAccess = async (actor, targetUserId) => {
  if (actor.role === 'admin') return;
  if (actor.role === 'user' && String(actor._id) === String(targetUserId)) return;

  if (actor.role === 'caretaker') {
    const assigned = await isCaretakerAssignedToUser(actor._id, targetUserId);
    if (assigned) return;
  }

  throw new ApiError(403, 'You are not authorized to access medical records for this user.');
};

/**
 * POST /api/medical-records
 */
const createMedicalRecord = asyncHandler(async (req, res) => {
  const { userId, ...recordData } = req.body;

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new ApiError(404, 'Target user not found.');
  }

  await ensureMedicalAccess(req.user, userId);

  const record = await MedicalRecord.create({
    ...recordData,
    user: userId,
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });

  return sendResponse(res, 201, 'Medical record created successfully', record);
});

/**
 * GET /api/medical-records/:userId
 */
const getMedicalRecordsByUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  await ensureMedicalAccess(req.user, userId);

  const records = await MedicalRecord.find({ user: userId })
    .populate('createdBy', 'name role')
    .populate('updatedBy', 'name role')
    .sort({ recordedAt: -1, createdAt: -1 });

  return sendResponse(res, 200, 'Medical records retrieved successfully', records);
});

/**
 * PATCH /api/medical-records/:recordId
 */
const updateMedicalRecord = asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findById(req.params.recordId);
  if (!record) {
    throw new ApiError(404, 'Medical record not found.');
  }

  await ensureMedicalAccess(req.user, record.user);

  Object.assign(record, req.body, { updatedBy: req.user._id });
  await record.save();

  return sendResponse(res, 200, 'Medical record updated successfully', record);
});

module.exports = {
  createMedicalRecord,
  getMedicalRecordsByUser,
  updateMedicalRecord,
};
