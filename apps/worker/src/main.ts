import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { QUEUE_NAMES } from '@standup/shared';
import { ingestRssProcessor } from './processors/ingest-rss.processor';
import { computeEmbeddingsProcessor } from './processors/compute-embeddings.processor';
import { clusterArticlesProcessor } from './processors/cluster-articles.processor';
import { summarizeStoryProcessor } from './processors/summarize-story.processor';
import { rankNotifyProcessor } from './processors/rank-notify.processor';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

const workers: Worker[] = [];

async function start() {
  console.log('Starting workers...');

  workers.push(
    new Worker(QUEUE_NAMES.INGEST_RSS, ingestRssProcessor, { connection }),
    new Worker(QUEUE_NAMES.COMPUTE_EMBEDDINGS, computeEmbeddingsProcessor, { connection }),
    new Worker(QUEUE_NAMES.CLUSTER_ARTICLES, clusterArticlesProcessor, { connection }),
    new Worker(QUEUE_NAMES.SUMMARIZE_STORY, summarizeStoryProcessor, { connection }),
    new Worker(QUEUE_NAMES.RANK_NOTIFY, rankNotifyProcessor, { connection }),
  );

  for (const worker of workers) {
    worker.on('completed', (job) => {
      console.log(`Job ${job.id} in ${job.queueName} completed`);
    });
    worker.on('failed', (job, err) => {
      console.error(`Job ${job?.id} in ${job?.queueName} failed:`, err.message);
    });
  }

  console.log('Workers started:', workers.map((w) => w.name).join(', '));
}

async function shutdown() {
  console.log('Shutting down workers...');
  await Promise.all(workers.map((w) => w.close()));
  await connection.quit();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start().catch((err) => {
  console.error('Failed to start workers:', err);
  process.exit(1);
});
