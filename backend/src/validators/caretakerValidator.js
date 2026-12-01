const { z } = require('zod');

const upsertCaretakerSchema = z.object({
  userId: z.string().optional(),
  qualifications: z.array(z.string().trim().min(1)).optional(),
  specializations: z.array(z.string().trim().min(1)).optional(),
  experienceYears: z.number().min(0).max(70).optional(),
  licenseNumber: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(1000).optional(),
  availabilityStatus: z.enum(['available', 'busy', 'offline']).optional(),
  maxAssignedUsers: z.number().int().min(1).max(50).optional(),
  isVerified: z.boolean().optional(),
});

const updateAvailabilitySchema = z.object({
  availabilityStatus: z.enum(['available', 'busy', 'offline']),
});

module.exports = { upsertCaretakerSchema, updateAvailabilitySchema };
