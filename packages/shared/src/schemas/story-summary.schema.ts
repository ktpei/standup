import { z } from 'zod';

export const StorySummarySchema = z.object({
  what_happened: z
    .string()
    .describe('Exactly 1 sentence, neutral factual core, past tense'),
  direct_implications: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe('First-order mechanical consequences only'),
  open_questions: z
    .array(z.string())
    .max(3)
    .nullable()
    .describe('Only when cluster is vague/conflicting/missing details'),
  confidence: z.enum(['low', 'medium', 'high']),
  confidence_rationale: z.string().max(100),
  tags: z.array(z.string()).min(3).max(7),
});

export type StorySummary = z.infer<typeof StorySummarySchema>;
