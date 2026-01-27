import { z } from 'zod';

export const RankResultSchema = z.object({
  global_importance: z
    .number()
    .min(0)
    .max(1)
    .describe('Event magnitude: 0=trivial, 1=major global event'),
  importance_reason: z.string().max(100),
  personal_relevance: z
    .number()
    .min(0)
    .max(1)
    .describe('Match to user interests: 0=unrelated, 1=direct match'),
  relevance_reason: z.string().max(100),
  bucket: z.enum(['notify_now', 'soon', 'digest', 'ignore']),
  bucket_reason: z.string().max(100),
});

export type RankResult = z.infer<typeof RankResultSchema>;

export type NotificationBucket = RankResult['bucket'];
