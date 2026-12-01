const Caretaker = require('../models/Caretaker');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/caretakers
 */
const listCaretakers = asyncHandler(async (req, res) => {
  const { availabilityStatus, isVerified, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (availabilityStatus) filter.availabilityStatus = availabilityStatus;
  if (isVerified !== undefined) filter.isVerified = isVerified === 'true';

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [caretakers, total] = await Promise.all([
    Caretaker.find(filter)
      .populate('user', 'name email phone isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Caretaker.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Caretakers retrieved successfully', caretakers, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

/**
 * GET /api/caretakers/:id
 */
const getCaretakerById = asyncHandler(async (req, res) => {
  const caretaker = await Caretaker.findById(req.params.id).populate(
    'user',
    'name email phone isActive'
  );

  if (!caretaker) {
    throw new ApiError(404, 'Caretaker profile not found.');
  }

  return sendResponse(res, 200, 'Caretaker retrieved successfully', caretaker);
});

/**
 * PUT /api/caretakers/profile
 */
const upsertCaretakerProfile = asyncHandler(async (req, res) => {
  const targetUserId =
    req.user.role === 'admin' && req.body.userId ? req.body.userId : req.user._id;

  const targetUser = await User.findById(targetUserId);
  if (!targetUser || targetUser.role !== 'caretaker') {
    throw new ApiError(400, 'Target user must exist and have the caretaker role.');
  }

  const updatePayload = { ...req.body };
  delete updatePayload.userId;
  if (req.user.role !== 'admin') {
    delete updatePayload.isVerified;
  }

  const caretaker = await Caretaker.findOneAndUpdate(
    { user: targetUserId },
    { $set: updatePayload, $setOnInsert: { user: targetUserId } },
    { new: true, upsert: true, runValidators: true }
  ).populate('user', 'name email phone');

  return sendResponse(res, 200, 'Caretaker profile saved successfully', caretaker);
});

/**
 * PATCH /api/caretakers/availability
 */
const updateAvailability = asyncHandler(async (req, res) => {
  const { availabilityStatus } = req.body;

  const caretaker = await Caretaker.findOneAndUpdate(
    { user: req.user._id },
    { availabilityStatus },
    { new: true, runValidators: true }
  ).populate('user', 'name email phone');

  if (!caretaker) {
    throw new ApiError(404, 'Caretaker profile not found.');
  }

  return sendResponse(res, 200, 'Availability updated successfully', caretaker);
});

/**
 * GET /api/caretakers/me/assigned-users
 */
const getAssignedUsers = asyncHandler(async (req, res) => {
  const caretaker = await Caretaker.findOne({ user: req.user._id });
  if (!caretaker) {
    throw new ApiError(404, 'Caretaker profile not found.');
  }

  const assignments = await Assignment.find({
    caretaker: caretaker._id,
    status: 'active',
  })
    .populate('user', 'name email phone dateOfBirth gender address emergencyContacts')
    .sort({ updatedAt: -1 });

  return sendResponse(res, 200, 'Assigned users retrieved successfully', assignments);
});

module.exports = {
  listCaretakers,
  getCaretakerById,
  upsertCaretakerProfile,
  updateAvailability,
  getAssignedUsers,
};
