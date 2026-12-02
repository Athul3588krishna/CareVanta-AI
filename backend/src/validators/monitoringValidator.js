const { z } = require('zod');

const createMonitoringEventSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  detectionType: z.string().trim().min(1, 'Detection type is required'),
  activityCategory: z.enum([
    'Normal Activity',
    'Potential Fall',
    'Abnormal Movement',
    'Prolonged Inactivity',
  ]),
  confidenceScore: z.number().min(0).max(1),
  detectedAt: z.coerce.date().optional(),
  cameraId: z.string().trim().min(1, 'Camera ID is required'),
  alertStatus: z
    .enum(['none', 'triggered', 'acknowledged', 'resolved', 'false_alarm'])
    .optional(),
  xaiExplanation: z
    .object({
      summary: z.string().trim().optional(),
      keyFactors: z.array(z.string().trim()).optional(),
      metadata: z.record(z.unknown()).optional(),
    })
    .optional(),
});

module.exports = { createMonitoringEventSchema };
