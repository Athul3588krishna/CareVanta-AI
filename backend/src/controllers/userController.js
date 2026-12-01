const User = require('../models/User');
const Caretaker = require('../models/Caretaker');
const Assignment = require('../models/Assignment');
const EmergencyAlert = require('../models/EmergencyAlert');
const MonitoringEvent = require('../models/MonitoringEvent');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  getAssignedUserIdsForCaretaker,
  isCaretakerAssignedToUser,
} = require('../services/accessService');

/**
 * GET /api/users
 */
const listUsers = asyncHandler(async (req, res) => {
  const { role, isActive, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (req.user.role === 'caretaker') {
    const assignedUserIds = await getAssignedUserIdsForCaretaker(req.user._id);
    filter._id = { $in: assignedUserIds };
  }

  if (role && req.user.role === 'admin') {
    filter.role = role;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive === 'true';
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Users retrieved successfully', users, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

/**
 * GET /api/users/:id
 */
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role === 'user' && String(req.user._id) !== String(id)) {
    throw new ApiError(403, 'You can only view your own user profile.');
  }

  if (req.user.role === 'caretaker' && String(req.user._id) !== String(id)) {
    const assigned = await isCaretakerAssignedToUser(req.user._id, id);
    if (!assigned) {
      throw new ApiError(403, 'You are not assigned to this user.');
    }
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return sendResponse(res, 200, 'User retrieved successfully', user);
});

/**
 * PATCH /api/users/:id
 */
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'admin' && String(req.user._id) !== String(id)) {
    throw new ApiError(403, 'You are not authorized to update this user.');
  }

  const updates = { ...req.body };
  if (req.user.role !== 'admin') {
    delete updates.role;
    delete updates.isActive;
  }

  const user = await User.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return sendResponse(res, 200, 'User updated successfully', user);
});

/**
 * GET /api/users/stats/overview (Admin only)
 */
const getSystemStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    elderlyUsers,
    caretakers,
    activeAssignments,
    activeAlerts,
    totalMonitoringEvents,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'user', isActive: true }),
    Caretaker.countDocuments(),
    Assignment.countDocuments({ status: 'active' }),
    EmergencyAlert.countDocuments({ status: { $in: ['active', 'countdown'] } }),
    MonitoringEvent.countDocuments(),
  ]);

  return sendResponse(res, 200, 'System statistics retrieved successfully', {
    totalUsers,
    elderlyUsers,
    caretakers,
    activeAssignments,
    activeAlerts,
    totalMonitoringEvents,
  });
});

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  getSystemStats,
};
