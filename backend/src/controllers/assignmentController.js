const Assignment = require('../models/Assignment');
const Caretaker = require('../models/Caretaker');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createAndEmitNotification } = require('../services/notificationService');

/**
 * POST /api/assignments
 */
const createAssignment = asyncHandler(async (req, res) => {
  const { caretakerId, notes, startDate } = req.body;
  const targetUserId =
    req.user.role === 'admin' && req.body.userId ? req.body.userId : req.user._id;

  const [targetUser, caretaker] = await Promise.all([
    User.findById(targetUserId),
    Caretaker.findById(caretakerId).populate('user', 'name email'),
  ]);

  if (!targetUser || targetUser.role !== 'user') {
    throw new ApiError(404, 'Target elderly user not found.');
  }

  if (!caretaker) {
    throw new ApiError(404, 'Caretaker not found.');
  }

  const existing = await Assignment.findOne({
    user: targetUserId,
    caretaker: caretakerId,
    status: { $in: ['pending', 'active'] },
  });

  if (existing) {
    throw new ApiError(409, 'An active or pending assignment already exists for this user and caretaker.');
  }

  const isAdminCreated = req.user.role === 'admin';
  const assignment = await Assignment.create({
    user: targetUserId,
    caretaker: caretakerId,
    requestedBy: req.user._id,
    approvedBy: isAdminCreated ? req.user._id : undefined,
    status: isAdminCreated ? 'active' : 'pending',
    notes,
    startDate: startDate || (isAdminCreated ? new Date() : undefined),
  });

  await createAndEmitNotification({
    recipientId: caretaker.user._id,
    type: 'assignment_update',
    title: isAdminCreated ? 'New Caretaker Assignment' : 'New Caretaker Request',
    message: isAdminCreated
      ? `You have been assigned to care for ${targetUser.name}.`
      : `${targetUser.name} has requested your caretaker services.`,
    relatedEntity: { entityType: 'Assignment', entityId: assignment._id },
    socketEvent: 'assignment:created',
  });

  return sendResponse(res, 201, 'Assignment created successfully', assignment);
});

/**
 * GET /api/assignments
 */
const listAssignments = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (req.user.role === 'user') {
    filter.user = req.user._id;
  } else if (req.user.role === 'caretaker') {
    const caretaker = await Caretaker.findOne({ user: req.user._id }).select('_id');
    if (!caretaker) {
      return sendResponse(res, 200, 'Assignments retrieved successfully', [], {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      });
    }
    filter.caretaker = caretaker._id;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [assignments, total] = await Promise.all([
    Assignment.find(filter)
      .populate('user', 'name email phone')
      .populate({
        path: 'caretaker',
        populate: { path: 'user', select: 'name email phone' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Assignment.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Assignments retrieved successfully', assignments, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

/**
 * PATCH /api/assignments/:id/status
 */
const updateAssignmentStatus = asyncHandler(async (req, res) => {
  const { status, careStatus, notes, cancellationReason } = req.body;
  const assignment = await Assignment.findById(req.params.id).populate('caretaker');

  if (!assignment) {
    throw new ApiError(404, 'Assignment not found.');
  }

  const isOwnerUser = String(assignment.user) === String(req.user._id);
  const isAssignedCaretaker =
    assignment.caretaker && String(assignment.caretaker.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin && !isOwnerUser && !isAssignedCaretaker) {
    throw new ApiError(403, 'You are not authorized to update this assignment.');
  }

  if (req.user.role === 'user') {
    if (status && status !== 'cancelled') {
      throw new ApiError(403, 'Users can only cancel their own assignment requests.');
    }
    if (careStatus) {
      throw new ApiError(403, 'Only caretakers or admins can update care status.');
    }
  }

  if (status) {
    assignment.status = status;
    if (status === 'active' && !assignment.startDate) {
      assignment.startDate = new Date();
      assignment.approvedBy = req.user._id;
    }
    if (status === 'completed' || status === 'cancelled') {
      assignment.endDate = new Date();
    }
  }

  if (careStatus) assignment.careStatus = careStatus;
  if (notes !== undefined) assignment.notes = notes;
  if (cancellationReason !== undefined) assignment.cancellationReason = cancellationReason;

  await assignment.save();

  const notifyRecipientId = isOwnerUser ? assignment.caretaker?.user : assignment.user;
  if (notifyRecipientId) {
    await createAndEmitNotification({
      recipientId: notifyRecipientId,
      type: 'assignment_update',
      title: 'Assignment Status Updated',
      message: `Assignment status is now "${assignment.status}" (Care status: ${assignment.careStatus}).`,
      relatedEntity: { entityType: 'Assignment', entityId: assignment._id },
      socketEvent: 'assignment:updated',
    });
  }

  return sendResponse(res, 200, 'Assignment updated successfully', assignment);
});

module.exports = {
  createAssignment,
  listAssignments,
  updateAssignmentStatus,
};
