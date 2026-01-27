import { Job } from 'bullmq';
import OpenAI from 'openai';
import { prisma, setArticleEmbedding } from '@standup/db';
import { EMBEDDING_MODEL } from '@standup/shared';
import { clusterArticlesQueue } from '../queues';

const openai = new OpenAI();

export async function computeEmbeddingsProcessor(job: Job<{ articleId: string }>) {
  const { articleId } = job.data;
  console.log(`Computing embedding for article ${articleId}`);

  const article = await prisma.article.findUnique({
    where: { id: articleId },
  });

  if (!article) {
    throw new Error(`Article ${articleId} not found`);
  }

  // Combine title and snippet for embedding
  const text = article.snippet
    ? `${article.title}\n\n${article.snippet}`
    : article.title;

  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  const embedding = response.data[0].embedding;

  await setArticleEmbedding(articleId, embedding, EMBEDDING_MODEL);

  // Queue clustering
  await clusterArticlesQueue.add('cluster', { articleId });

  return { articleId, embeddingDim: embedding.length };
}
