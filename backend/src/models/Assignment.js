const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    caretaker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Caretaker',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'cancelled', 'rejected'],
      default: 'pending',
    },
    careStatus: {
      type: String,
      enum: ['stable', 'attention_needed', 'critical', 'inactive'],
      default: 'stable',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

assignmentSchema.index({ user: 1, status: 1 });
assignmentSchema.index({ caretaker: 1, status: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
