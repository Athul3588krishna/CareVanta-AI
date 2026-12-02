const { z } = require('zod');

const createAlertSchema = z.object({
  userId: z.string().optional(),
  monitoringEventId: z.string().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  status: z.enum(['active', 'countdown']).optional(),
  message: z.string().trim().min(1, 'Alert message is required').max(500),
});

const updateAlertStatusSchema = z.object({
  status: z.enum(['acknowledged', 'resolved', 'cancelled', 'false_alarm']),
  resolutionNotes: z.string().trim().max(1000).optional(),
});

module.exports = { createAlertSchema, updateAlertStatusSchema };
