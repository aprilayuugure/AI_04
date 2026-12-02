import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['leader', 'member'], {
    errorMap: () => ({ message: 'Role must be leader or member' }),
  }),
});
