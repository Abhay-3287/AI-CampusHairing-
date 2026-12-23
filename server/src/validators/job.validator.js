import { z } from 'zod';

const JOB_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'];

const safeApplyUrlSchema = z
  .string()
  .trim()
  .max(500, 'Apply URL is too long')
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Apply URL must start with http:// or https://');

const optionalDeadlineSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((val) => {
    if (!val) return null;
    return val;
  })
  .refine((val) => val === null || !Number.isNaN(Date.parse(val)), 'Invalid deadline date');

export const createJobSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title is too long'),
  company: z.string().trim().min(1, 'Company is required').max(120, 'Company is too long'),
  description: z.string().trim().min(1, 'Description is required').max(3000, 'Description is too long'),
  requiredSkills: z.array(z.string().trim().min(1)).min(1, 'At least one required skill is needed'),
  location: z.string().trim().max(120, 'Location is too long').optional().default(''),
  jobType: z.enum(JOB_TYPES).optional().default('Full-time'),
  salaryPackage: z.string().trim().max(100, 'Salary / package is too long').optional().default(''),
  eligibility: z.string().trim().max(300, 'Eligibility is too long').optional().default(''),
  deadline: optionalDeadlineSchema,
  applyUrl: safeApplyUrlSchema.optional().default(''),
}).strict();

export const updateJobSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title is too long').optional(),
  company: z.string().trim().min(1, 'Company is required').max(120, 'Company is too long').optional(),
  description: z.string().trim().min(1, 'Description is required').max(3000, 'Description is too long').optional(),
  requiredSkills: z.array(z.string().trim().min(1)).min(1, 'At least one required skill is needed').optional(),
  location: z.string().trim().max(120, 'Location is too long').optional(),
  jobType: z.enum(JOB_TYPES).optional(),
  salaryPackage: z.string().trim().max(100, 'Salary / package is too long').optional(),
  eligibility: z.string().trim().max(300, 'Eligibility is too long').optional(),
  deadline: optionalDeadlineSchema,
  applyUrl: safeApplyUrlSchema.optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const jobQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().default(''),
  sortBy: z.enum(['title', 'company', 'createdAt']).default('createdAt'),
  status: z.enum(['all', 'active', 'inactive']).optional().default('all'),
}).passthrough();
