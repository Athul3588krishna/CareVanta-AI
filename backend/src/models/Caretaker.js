const mongoose = require('mongoose');

const caretakerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    specializations: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    licenseNumber: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'busy', 'offline'],
      default: 'available',
    },
    maxAssignedUsers: {
      type: Number,
      min: 1,
      default: 5,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

caretakerSchema.index({ availabilityStatus: 1, isVerified: 1 });

module.exports = mongoose.model('Caretaker', caretakerSchema);
