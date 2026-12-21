import { z } from 'zod';

export const createJobSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  company: z.string().trim().min(1, 'Company is required'),
  description: z.string().trim().min(1, 'Description is required'),
  requiredSkills: z.array(z.string().trim().min(1)).min(1, 'At least one required skill is needed'),
}).strict();

export const updateJobSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').optional(),
  company: z.string().trim().min(1, 'Company is required').optional(),
  description: z.string().trim().min(1, 'Description is required').optional(),
  requiredSkills: z.array(z.string().trim().min(1)).min(1, 'At least one required skill is needed').optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const jobQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().default(''),
  sortBy: z.enum(['title', 'company', 'createdAt']).default('createdAt'),
}).passthrough();
