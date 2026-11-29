const mongoose = require('mongoose');

const ACTIVITY_CATEGORIES = [
  'Normal Activity',
  'Potential Fall',
  'Abnormal Movement',
  'Prolonged Inactivity',
];

const monitoringEventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    detectionType: {
      type: String,
      required: true,
      trim: true,
    },
    activityCategory: {
      type: String,
      enum: ACTIVITY_CATEGORIES,
      required: true,
    },
    confidenceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    detectedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    cameraId: {
      type: String,
      required: true,
      trim: true,
    },
    alertStatus: {
      type: String,
      enum: ['none', 'triggered', 'acknowledged', 'resolved', 'false_alarm'],
      default: 'none',
    },
    xaiExplanation: {
      summary: { type: String, trim: true },
      keyFactors: { type: [String], default: [] },
      metadata: { type: mongoose.Schema.Types.Mixed },
    },
    linkedAlert: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyAlert',
    },
  },
  {
    timestamps: true,
  }
);

monitoringEventSchema.index({ user: 1, detectedAt: -1 });
monitoringEventSchema.index({ activityCategory: 1, alertStatus: 1 });

const MonitoringEvent = mongoose.model('MonitoringEvent', monitoringEventSchema);
MonitoringEvent.ACTIVITY_CATEGORIES = ACTIVITY_CATEGORIES;

module.exports = MonitoringEvent;
