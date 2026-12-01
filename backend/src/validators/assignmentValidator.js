const { z } = require('zod');

const createAssignmentSchema = z.object({
  userId: z.string().optional(),
  caretakerId: z.string().min(1, 'Caretaker ID is required'),
  notes: z.string().trim().max(1000).optional(),
  startDate: z.coerce.date().optional(),
});

const updateAssignmentStatusSchema = z.object({
  status: z.enum(['pending', 'active', 'completed', 'cancelled', 'rejected']).optional(),
  careStatus: z.enum(['stable', 'attention_needed', 'critical', 'inactive']).optional(),
  notes: z.string().trim().max(1000).optional(),
  cancellationReason: z.string().trim().max(500).optional(),
});

module.exports = { createAssignmentSchema, updateAssignmentStatusSchema };
