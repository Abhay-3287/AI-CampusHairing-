import { z } from 'zod';

export const startInterviewSchema = z.object({
  jobRoleId: z.string().regex(/^[\da-f]{24}$/i, 'A valid job role ID is required'),
}).strict();

export const submitAnswerSchema = z.object({
  answer: z.string().trim().min(5, 'Answer must be at least 5 characters').max(3000, 'Answer must be 3000 characters or fewer'),
}).strict();

export const llmEvaluationSchema = z.object({
  score: z.number().min(0).max(10),
  feedback: z.string().min(1),
}).strict();
