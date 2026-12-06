const EmergencyAlert = require('../models/EmergencyAlert');
const MonitoringEvent = require('../models/MonitoringEvent');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { emitToRole, emitToUser } = require('../config/socket');
const {
  getAssignedUserIdsForCaretaker,
  getActiveAssignmentsForUser,
  isCaretakerAssignedToUser,
} = require('../services/accessService');
const { createAndEmitNotification } = require('../services/notificationService');
const {
  scheduleCountdownEscalation,
  clearCountdownEscalation,
} = require('../services/alertEscalationService');

/**
 * POST /api/alerts
 */
const createAlert = asyncHandler(async (req, res) => {
  const { monitoringEventId, severity, status, message } = req.body;
  let targetUserId = req.user._id;

  if (req.body.userId && String(req.body.userId) !== String(req.user._id)) {
    if (req.user.role === 'user') {
      throw new ApiError(403, 'Users can only create emergency alerts for themselves.');
    }
    if (req.user.role === 'caretaker') {
      const assigned = await isCaretakerAssignedToUser(req.user._id, req.body.userId);
      if (!assigned) {
        throw new ApiError(403, 'You are not assigned to this user.');
      }
    }
    targetUserId = req.body.userId;
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new ApiError(404, 'Target user not found.');
  }

  const activeAssignments = await getActiveAssignmentsForUser(targetUserId);
  const caretakerIds = activeAssignments.map((a) => a.caretaker._id);

  const triggeredBy =
    req.user.role === 'caretaker'
      ? 'caretaker'
      : req.user.role === 'admin'
      ? 'system'
      : 'user';

  const alert = await EmergencyAlert.create({
    user: targetUserId,
    monitoringEvent: monitoringEventId,
    triggeredBy,
    severity: severity || 'high',
    status: status || 'active',
    message,
    notifiedCaretakers: caretakerIds,
  });

  if (alert.status === 'countdown') {
    scheduleCountdownEscalation(alert._id);
  }

  emitToUser(String(targetUserId), 'alert:new', alert);
  emitToRole('admin', 'alert:new', alert);

  await Promise.all(
    activeAssignments.map((assignment) =>
      createAndEmitNotification({
        recipientId: assignment.caretaker.user._id,
        type: 'emergency_alert',
        title: `Emergency Alert (${alert.severity.toUpperCase()})`,
        message: `${targetUser.name}: ${alert.message}`,
        relatedEntity: { entityType: 'EmergencyAlert', entityId: alert._id },
        socketEvent: 'alert:new',
      })
    )
  );

  return sendResponse(res, 201, 'Emergency alert created successfully', alert);
});

/**
 * GET /api/alerts
 */
const listAlerts = asyncHandler(async (req, res) => {
  const { status, severity, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (req.user.role === 'user') {
    filter.user = req.user._id;
  } else if (req.user.role === 'caretaker') {
    const assignedUserIds = await getAssignedUserIdsForCaretaker(req.user._id);
    filter.user = { $in: assignedUserIds };
  }

  if (status) filter.status = status;
  if (severity) filter.severity = severity;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [alerts, total] = await Promise.all([
    EmergencyAlert.find(filter)
      .populate('user', 'name email phone')
      .populate('acknowledgedBy', 'name role')
      .populate('resolvedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    EmergencyAlert.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Emergency alerts retrieved successfully', alerts, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

/**
 * PATCH /api/alerts/:id/status
 */
const updateAlertStatus = asyncHandler(async (req, res) => {
  const { status, resolutionNotes } = req.body;
  const alert = await EmergencyAlert.findById(req.params.id);

  if (!alert) {
    throw new ApiError(404, 'Emergency alert not found.');
  }

  const isOwnerUser = String(alert.user) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  let isAssignedCaretaker = false;

  if (req.user.role === 'caretaker') {
    isAssignedCaretaker = await isCaretakerAssignedToUser(req.user._id, alert.user);
  }

  if (!isAdmin && !isOwnerUser && !isAssignedCaretaker) {
    throw new ApiError(403, 'You are not authorized to update this emergency alert.');
  }

  if (req.user.role === 'user' && !['cancelled', 'false_alarm'].includes(status)) {
    throw new ApiError(403, 'Users can only cancel or mark an alert as false alarm.');
  }

  alert.status = status;
  if (resolutionNotes !== undefined) {
    alert.resolutionNotes = resolutionNotes;
  }

  const now = new Date();
  if (status === 'acknowledged') {
    alert.acknowledgedBy = req.user._id;
    alert.acknowledgedAt = now;
  } else if (status === 'resolved' || status === 'false_alarm') {
    alert.resolvedBy = req.user._id;
    alert.resolvedAt = now;
  } else if (status === 'cancelled') {
    alert.cancelledBy = req.user._id;
    alert.cancelledAt = now;
  }

  await alert.save();
  clearCountdownEscalation(alert._id);

  if (alert.monitoringEvent) {
    const eventStatusMap = {
      acknowledged: 'acknowledged',
      resolved: 'resolved',
      cancelled: 'resolved',
      false_alarm: 'false_alarm',
    };
    await MonitoringEvent.findByIdAndUpdate(alert.monitoringEvent, {
      alertStatus: eventStatusMap[status] || 'resolved',
    });
  }

  emitToUser(String(alert.user), 'alert:status_updated', alert);
  emitToRole('admin', 'alert:status_updated', alert);

  return sendResponse(res, 200, 'Emergency alert status updated successfully', alert);
});

module.exports = {
  createAlert,
  listAlerts,
  updateAlertStatus,
};
