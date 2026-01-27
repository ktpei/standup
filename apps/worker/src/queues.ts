import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { QUEUE_NAMES } from '@standup/shared';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const ingestRssQueue = new Queue(QUEUE_NAMES.INGEST_RSS, { connection });
export const computeEmbeddingsQueue = new Queue(QUEUE_NAMES.COMPUTE_EMBEDDINGS, { connection });
export const clusterArticlesQueue = new Queue(QUEUE_NAMES.CLUSTER_ARTICLES, { connection });
export const summarizeStoryQueue = new Queue(QUEUE_NAMES.SUMMARIZE_STORY, { connection });
export const rankNotifyQueue = new Queue(QUEUE_NAMES.RANK_NOTIFY, { connection });
export const deliverPushQueue = new Queue(QUEUE_NAMES.DELIVER_PUSH, { connection });

// Schedule RSS ingestion every 15 minutes
export async function scheduleIngestion() {
  await ingestRssQueue.upsertJobScheduler(
    'scheduled-ingest',
    { pattern: '*/15 * * * *' },
    { name: 'ingest-all-sources', data: {} }
  );
}
