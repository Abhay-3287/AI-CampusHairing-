import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password is too long'),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(1, 'Password is required').max(72, 'Password is too long'),
}).strict();

export const googleLoginSchema = z.object({
  credential: z.string().trim().min(1, 'Google credential is required'),
}).strict();
