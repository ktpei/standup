export const QUEUE_NAMES = {
  INGEST_RSS: 'ingest-rss',
  COMPUTE_EMBEDDINGS: 'compute-embeddings',
  CLUSTER_ARTICLES: 'cluster-articles',
  SUMMARIZE_STORY: 'summarize-story',
  RANK_NOTIFY: 'rank-notify',
  DELIVER_PUSH: 'deliver-push',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
