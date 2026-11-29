const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    monitoringEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MonitoringEvent',
    },
    triggeredBy: {
      type: String,
      enum: ['ai_service', 'user', 'caretaker', 'system'],
      default: 'ai_service',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'high',
    },
    status: {
      type: String,
      enum: ['active', 'countdown', 'acknowledged', 'resolved', 'cancelled', 'false_alarm'],
      default: 'active',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    notifiedCaretakers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Caretaker',
      },
    ],
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    acknowledgedAt: {
      type: Date,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancelledAt: {
      type: Date,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  }
);

emergencyAlertSchema.index({ user: 1, createdAt: -1 });
emergencyAlertSchema.index({ status: 1, severity: 1 });

module.exports = mongoose.model('EmergencyAlert', emergencyAlertSchema);
