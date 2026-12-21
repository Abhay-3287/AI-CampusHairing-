import { z } from 'zod';

export const llmScanOutputSchema = z.object({
  heuristicScore: z.number().min(0).max(100),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  feedback: z.string().min(1),
}).strict();

export const createScanSchema = z.object({
  jobRoleId: z.string().regex(/^[\da-f]{24}$/i, 'A valid job role ID is required'),
}).strict();

export const createTextScanSchema = z.object({
  jobRoleId: z.string().regex(/^[\da-f]{24}$/i, 'A valid job role ID is required'),
  resumeText: z.string().trim().min(20, 'Resume text must be at least 20 characters').max(50000, 'Resume text is too long'),
}).strict();