import { z } from 'zod';

export const USER_ROLES = ['leader', 'member'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(USER_ROLES, {
    errorMap: () => ({ message: 'Role must be leader or member' }),
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
