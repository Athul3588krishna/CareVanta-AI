const { z } = require('zod');

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(6).max(20).optional(),
  dateOfBirth: z.coerce.date().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
  role: z.enum(['admin', 'caretaker', 'user']).optional(),
  emergencyContacts: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        relationship: z.string().trim().min(1),
        phone: z.string().trim().min(6),
        email: z.string().trim().email().optional(),
      })
    )
    .optional(),
});

module.exports = { updateUserSchema };
