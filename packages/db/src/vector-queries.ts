import { Prisma } from '@prisma/client';
import { prisma } from './client.js';

// Embedding dimension for OpenAI text-embedding-3-small
export const EMBEDDING_DIM = 1536;

/**
 * Add vector columns to tables (run after initial migration).
 * This is idempotent - safe to run multiple times.
 */
export async function ensureVectorColumns(): Promise<void> {
  // Add embedding column to articles if not exists
  await prisma.$executeRaw`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'articles' AND column_name = 'embedding'
      ) THEN
        ALTER TABLE articles ADD COLUMN embedding vector(1536);
      END IF;
    END $$;
  `;

  // Add centroid column to stories if not exists
  await prisma.$executeRaw`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'stories' AND column_name = 'centroid'
      ) THEN
        ALTER TABLE stories ADD COLUMN centroid vector(1536);
      END IF;
    END $$;
  `;
}

/**
 * Store an embedding for an article.
 */
export async function setArticleEmbedding(
  articleId: string,
  embedding: number[],
  model: string = 'text-embedding-3-small'
): Promise<void> {
  const embeddingStr = `[${embedding.join(',')}]`;
  await prisma.$executeRaw`
    UPDATE articles
    SET embedding = ${embeddingStr}::vector,
        embedding_model = ${model}
    WHERE id = ${articleId}::uuid
  `;
}

/**
 * Find articles similar to a given embedding within a time window.
 * Uses exact L2 distance (<->) for V1.
 */
export async function findSimilarArticles(
  embedding: number[],
  options: {
    limit?: number;
    maxDistance?: number;
    hoursBack?: number;
    excludeArticleIds?: string[];
  } = {}
): Promise<Array<{ id: string; title: string; distance: number }>> {
  const {
    limit = 50,
    maxDistance = 0.5,
    hoursBack = 48,
    excludeArticleIds = [],
  } = options;

  const embeddingStr = `[${embedding.join(',')}]`;
  const cutoffTime = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

  let query = Prisma.sql`
    SELECT
      id::text,
      title,
      embedding <-> ${embeddingStr}::vector AS distance
    FROM articles
    WHERE
      embedding IS NOT NULL
      AND published_at >= ${cutoffTime}
  `;

  if (excludeArticleIds.length > 0) {
    query = Prisma.sql`
      SELECT
        id::text,
        title,
        embedding <-> ${embeddingStr}::vector AS distance
      FROM articles
      WHERE
        embedding IS NOT NULL
        AND published_at >= ${cutoffTime}
        AND id NOT IN (${Prisma.join(excludeArticleIds.map(id => Prisma.sql`${id}::uuid`))})
      ORDER BY embedding <-> ${embeddingStr}::vector
      LIMIT ${limit}
    `;
  } else {
    query = Prisma.sql`
      SELECT
        id::text,
        title,
        embedding <-> ${embeddingStr}::vector AS distance
      FROM articles
      WHERE
        embedding IS NOT NULL
        AND published_at >= ${cutoffTime}
      ORDER BY embedding <-> ${embeddingStr}::vector
      LIMIT ${limit}
    `;
  }

  const results = await prisma.$queryRaw<
    Array<{ id: string; title: string; distance: number }>
  >(query);

  return results.filter(r => r.distance <= maxDistance);
}

/**
 * Find articles that could belong to an existing story cluster.
 */
export async function findArticlesForStory(
  storyId: string,
  options: {
    maxDistance?: number;
    hoursBack?: number;
    limit?: number;
  } = {}
): Promise<Array<{ id: string; title: string; distance: number }>> {
  const { maxDistance = 0.4, hoursBack = 48, limit = 100 } = options;
  const cutoffTime = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

  return prisma.$queryRaw`
    SELECT
      a.id::text,
      a.title,
      a.embedding <-> s.centroid AS distance
    FROM articles a
    CROSS JOIN stories s
    WHERE
      s.id = ${storyId}::uuid
      AND a.embedding IS NOT NULL
      AND s.centroid IS NOT NULL
      AND a.published_at >= ${cutoffTime}
      AND a.embedding <-> s.centroid <= ${maxDistance}
      AND NOT EXISTS (
        SELECT 1 FROM story_articles sa
        WHERE sa.article_id = a.id AND sa.story_id = s.id
      )
    ORDER BY a.embedding <-> s.centroid
    LIMIT ${limit}
  `;
}

/**
 * Find stories that a new article might belong to.
 */
export async function findStoriesForArticle(
  embedding: number[],
  options: {
    maxDistance?: number;
    limit?: number;
  } = {}
): Promise<Array<{ id: string; canonical_headline: string; distance: number }>> {
  const { maxDistance = 0.4, limit = 5 } = options;
  const embeddingStr = `[${embedding.join(',')}]`;

  return prisma.$queryRaw`
    SELECT
      id::text,
      canonical_headline,
      centroid <-> ${embeddingStr}::vector AS distance
    FROM stories
    WHERE
      status = 'active'
      AND centroid IS NOT NULL
      AND centroid <-> ${embeddingStr}::vector <= ${maxDistance}
    ORDER BY centroid <-> ${embeddingStr}::vector
    LIMIT ${limit}
  `;
}

/**
 * Check if two stories should be merged based on centroid similarity.
 */
export async function shouldMergeStories(
  storyId1: string,
  storyId2: string,
  mergeThreshold: number = 0.3
): Promise<{ shouldMerge: boolean; distance: number }> {
  const result = await prisma.$queryRaw<Array<{ distance: number }>>`
    SELECT s1.centroid <-> s2.centroid AS distance
    FROM stories s1, stories s2
    WHERE s1.id = ${storyId1}::uuid
      AND s2.id = ${storyId2}::uuid
      AND s1.centroid IS NOT NULL
      AND s2.centroid IS NOT NULL
  `;

  const distance = result[0]?.distance ?? Infinity;
  return { shouldMerge: distance <= mergeThreshold, distance };
}

/**
 * Update story centroid after adding/removing articles.
 */
export async function updateStoryCentroid(storyId: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE stories
    SET
      centroid = (
        SELECT AVG(a.embedding)
        FROM articles a
        JOIN story_articles sa ON sa.article_id = a.id
        WHERE sa.story_id = ${storyId}::uuid
          AND a.embedding IS NOT NULL
      ),
      cluster_radius = (
        SELECT MAX(a.embedding <-> sub.centroid)
        FROM articles a
        JOIN story_articles sa ON sa.article_id = a.id
        CROSS JOIN (
          SELECT AVG(a2.embedding) as centroid
          FROM articles a2
          JOIN story_articles sa2 ON sa2.article_id = a2.id
          WHERE sa2.story_id = ${storyId}::uuid
            AND a2.embedding IS NOT NULL
        ) sub
        WHERE sa.story_id = ${storyId}::uuid
          AND a.embedding IS NOT NULL
      ),
      article_count = (
        SELECT COUNT(*) FROM story_articles WHERE story_id = ${storyId}::uuid
      ),
      updated_at = NOW()
    WHERE id = ${storyId}::uuid
  `;
}

/**
 * Get unclustered articles (articles with embeddings but not in any story).
 */
export async function getUnclusteredArticles(options: {
  hoursBack?: number;
  limit?: number;
} = {}): Promise<Array<{ id: string; title: string; publishedAt: Date | null }>> {
  const { hoursBack = 48, limit = 100 } = options;
  const cutoffTime = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

  return prisma.$queryRaw`
    SELECT a.id::text, a.title, a.published_at as "publishedAt"
    FROM articles a
    WHERE a.embedding IS NOT NULL
      AND a.published_at >= ${cutoffTime}
      AND NOT EXISTS (
        SELECT 1 FROM story_articles sa WHERE sa.article_id = a.id
      )
    ORDER BY a.published_at DESC
    LIMIT ${limit}
  `;
}
