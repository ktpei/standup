import { Job } from 'bullmq';
import Parser from 'rss-parser';
import crypto from 'crypto';
import { prisma } from '@standup/db';
import { computeEmbeddingsQueue } from '../queues';

const parser = new Parser();

export async function ingestRssProcessor(job: Job) {
  console.log(`Processing ingest-rss job ${job.id}`);

  // Get active sources
  const sources = await prisma.source.findMany({
    where: { isActive: true },
  });

  let totalIngested = 0;

  for (const source of sources) {
    try {
      const feed = await parser.parseURL(source.url);

      for (const item of feed.items) {
        if (!item.link || !item.title) continue;

        const urlHash = crypto.createHash('sha256').update(item.link).digest('hex');

        // Upsert article (skip if exists)
        const existing = await prisma.article.findUnique({
          where: { urlHash },
        });

        if (existing) continue;

        const article = await prisma.article.create({
          data: {
            sourceId: source.id,
            externalId: item.guid || null,
            url: item.link,
            urlHash,
            title: item.title,
            snippet: item.contentSnippet || item.content?.slice(0, 500) || null,
            author: item.creator || null,
            publisher: feed.title || source.name,
            publishedAt: item.pubDate ? new Date(item.pubDate) : null,
          },
        });

        // Queue embedding computation
        await computeEmbeddingsQueue.add('compute', { articleId: article.id });
        totalIngested++;
      }

      // Update last fetched
      await prisma.source.update({
        where: { id: source.id },
        data: { lastFetchedAt: new Date() },
      });
    } catch (err) {
      console.error(`Failed to ingest source ${source.name}:`, err);
    }
  }

  return { ingested: totalIngested };
}
