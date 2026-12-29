import { z } from 'zod';

export const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Enter your name').optional(),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

export const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
});
