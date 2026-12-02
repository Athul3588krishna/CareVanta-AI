const { z } = require('zod');

const medicationSchema = z.object({
  name: z.string().trim().min(1),
  dosage: z.string().trim().optional(),
  frequency: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

const createMedicalRecordSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  bloodGroup: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'])
    .optional(),
  allergies: z.array(z.string().trim().min(1)).optional(),
  chronicConditions: z.array(z.string().trim().min(1)).optional(),
  medications: z.array(medicationSchema).optional(),
  doctorNotes: z.string().trim().max(2000).optional(),
  primaryPhysician: z
    .object({
      name: z.string().trim().optional(),
      phone: z.string().trim().optional(),
      hospital: z.string().trim().optional(),
    })
    .optional(),
  sensitivityLevel: z.enum(['standard', 'restricted']).optional(),
  recordedAt: z.coerce.date().optional(),
});

const updateMedicalRecordSchema = createMedicalRecordSchema.omit({ userId: true }).partial();

module.exports = { createMedicalRecordSchema, updateMedicalRecordSchema };
