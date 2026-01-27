import { Job } from 'bullmq';
import { prisma, findStoriesForArticle, updateStoryCentroid } from '@standup/db';
import { SIMILARITY_THRESHOLD } from '@standup/shared';
import { summarizeStoryQueue } from '../queues';

export async function clusterArticlesProcessor(job: Job<{ articleId: string }>) {
  const { articleId } = job.data;
  console.log(`Clustering article ${articleId}`);

  // Get article embedding via raw query
  const articles = await prisma.$queryRaw<Array<{ embedding: string }>>`
    SELECT embedding::text FROM articles WHERE id = ${articleId}::uuid
  `;

  if (!articles[0]?.embedding) {
    throw new Error(`Article ${articleId} has no embedding`);
  }

  // Parse embedding from postgres text format
  const embedding = JSON.parse(articles[0].embedding) as number[];

  // Find matching stories
  const matchingStories = await findStoriesForArticle(embedding, {
    maxDistance: SIMILARITY_THRESHOLD,
    limit: 1,
  });

  let storyId: string;
  let isNewStory = false;

  if (matchingStories.length > 0) {
    // Add to existing story
    storyId = matchingStories[0].id;

    await prisma.storyArticle.create({
      data: {
        storyId,
        articleId,
        similarityScore: matchingStories[0].distance,
      },
    });

    await updateStoryCentroid(storyId);
  } else {
    // Create new story
    const article = await prisma.article.findUnique({
      where: { id: articleId },
    });

    if (!article) throw new Error(`Article ${articleId} not found`);

    const story = await prisma.story.create({
      data: {
        canonicalHeadline: article.title,
        canonicalArticleId: articleId,
        firstArticleAt: article.publishedAt || new Date(),
        lastArticleAt: article.publishedAt || new Date(),
        articleCount: 1,
      },
    });

    storyId = story.id;
    isNewStory = true;

    await prisma.storyArticle.create({
      data: {
        storyId,
        articleId,
        similarityScore: 0,
      },
    });

    await updateStoryCentroid(storyId);
  }

  // Queue summarization if story has enough articles or is new
  const story = await prisma.story.findUnique({ where: { id: storyId } });

  if (story && (isNewStory || story.articleCount >= 2)) {
    await summarizeStoryQueue.add('summarize', { storyId });
  }

  return { storyId, isNewStory };
}
