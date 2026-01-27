export { prisma, PrismaClient } from './client.js';
export * from './vector-queries.js';

// Re-export Prisma types for convenience
export type {
  Source,
  Article,
  Story,
  StoryArticle,
  User,
  UserInterest,
  UserSettings,
  DeviceToken,
  NotificationEvent,
  FeedbackEvent,
} from '@prisma/client';
