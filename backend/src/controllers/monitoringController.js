const MonitoringEvent = require('../models/MonitoringEvent');
const EmergencyAlert = require('../models/EmergencyAlert');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { emitMonitoringUpdate, emitToRole, emitToUser } = require('../config/socket');
const {
  getAssignedUserIdsForCaretaker,
  getActiveAssignmentsForUser,
} = require('../services/accessService');
const { createAndEmitNotification } = require('../services/notificationService');
const { scheduleCountdownEscalation } = require('../services/alertEscalationService');

/**
 * POST /api/monitoring/events
 * Receives activity/fall detection events from the Python AI service or Admin.
 */
const createMonitoringEvent = asyncHandler(async (req, res) => {
  const {
    userId,
    detectionType,
    activityCategory,
    confidenceScore,
    detectedAt,
    cameraId,
    alertStatus,
    xaiExplanation,
  } = req.body;

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new ApiError(404, 'Target user not found.');
  }

  const shouldTriggerAlert =
    alertStatus === 'triggered' ||
    (alertStatus === undefined && activityCategory !== 'Normal Activity');

  const event = await MonitoringEvent.create({
    user: userId,
    detectionType,
    activityCategory,
    confidenceScore,
    detectedAt: detectedAt || new Date(),
    cameraId,
    alertStatus: shouldTriggerAlert ? 'triggered' : alertStatus || 'none',
    xaiExplanation,
  });

  let createdAlert = null;
  if (shouldTriggerAlert) {
    const activeAssignments = await getActiveAssignmentsForUser(userId);
    const caretakerIds = activeAssignments.map((a) => a.caretaker._id);

    const severity = activityCategory === 'Potential Fall' ? 'critical' : 'high';
    const message = `${activityCategory} detected on camera ${cameraId} (confidence: ${Math.round(
      confidenceScore * 100
    )}%).`;

    createdAlert = await EmergencyAlert.create({
      user: userId,
      monitoringEvent: event._id,
      triggeredBy: 'ai_service',
      severity,
      status: 'countdown',
      message,
      notifiedCaretakers: caretakerIds,
    });

    event.linkedAlert = createdAlert._id;
    await event.save();

    scheduleCountdownEscalation(createdAlert._id);

    emitToUser(String(userId), 'alert:new', createdAlert);
    emitToRole('admin', 'alert:new', createdAlert);

    await Promise.all(
      activeAssignments.map((assignment) =>
        createAndEmitNotification({
          recipientId: assignment.caretaker.user._id,
          type: 'emergency_alert',
          title: `Emergency: ${activityCategory}`,
          message: `${targetUser.name}: ${message}`,
          relatedEntity: { entityType: 'EmergencyAlert', entityId: createdAlert._id },
          socketEvent: 'alert:new',
        })
      )
    );
  }

  emitMonitoringUpdate(String(userId), 'monitoring:event', event);

  return sendResponse(res, 201, 'Monitoring event recorded successfully', {
    event,
    ...(createdAlert ? { alert: createdAlert } : {}),
  });
});

/**
 * GET /api/monitoring/events
 */
const listMonitoringEvents = asyncHandler(async (req, res) => {
  const { userId, activityCategory, alertStatus, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (req.user.role === 'user') {
    filter.user = req.user._id;
  } else if (req.user.role === 'caretaker') {
    const assignedUserIds = await getAssignedUserIdsForCaretaker(req.user._id);
    if (userId) {
      const isAssigned = assignedUserIds.some((id) => String(id) === String(userId));
      if (!isAssigned) {
        throw new ApiError(403, 'You are not assigned to this user.');
      }
      filter.user = userId;
    } else {
      filter.user = { $in: assignedUserIds };
    }
  } else if (userId) {
    filter.user = userId;
  }

  if (activityCategory) filter.activityCategory = activityCategory;
  if (alertStatus) filter.alertStatus = alertStatus;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [events, total] = await Promise.all([
    MonitoringEvent.find(filter)
      .populate('user', 'name email')
      .populate('linkedAlert', 'status severity')
      .sort({ detectedAt: -1 })
      .skip(skip)
      .limit(limitNum),
    MonitoringEvent.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Monitoring events retrieved successfully', events, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  });
});

/**
 * GET /api/monitoring/summary
 * Returns daily (24h) or weekly (7d) activity counts by category.
 */
const getMonitoringSummary = asyncHandler(async (req, res) => {
  const { userId, period = 'weekly' } = req.query;
  const days = period === 'daily' ? 1 : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const matchStage = { detectedAt: { $gte: since } };

  if (req.user.role === 'user') {
    matchStage.user = req.user._id;
  } else if (req.user.role === 'caretaker') {
    const assignedUserIds = await getAssignedUserIdsForCaretaker(req.user._id);
    if (userId) {
      const isAssigned = assignedUserIds.some((id) => String(id) === String(userId));
      if (!isAssigned) {
        throw new ApiError(403, 'You are not assigned to this user.');
      }
      matchStage.user = assignedUserIds.find((id) => String(id) === String(userId));
    } else {
      matchStage.user = { $in: assignedUserIds };
    }
  } else if (userId) {
    matchStage.user = req.user._id.constructor.createFromHexString(userId);
  }

  const categoryCounts = await MonitoringEvent.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$activityCategory',
        count: { $sum: 1 },
        avgConfidence: { $avg: '$confidenceScore' },
      },
    },
  ]);

  const summary = {
    period: period === 'daily' ? 'daily' : 'weekly',
    since,
    totalEvents: categoryCounts.reduce((acc, item) => acc + item.count, 0),
    byCategory: categoryCounts.map((item) => ({
      category: item._id,
      count: item.count,
      avgConfidence: Number((item.avgConfidence || 0).toFixed(3)),
    })),
  };

  return sendResponse(res, 200, 'Monitoring summary retrieved successfully', summary);
});

module.exports = {
  createMonitoringEvent,
  listMonitoringEvents,
  getMonitoringSummary,
};
