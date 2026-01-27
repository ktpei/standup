import { Job } from 'bullmq';
import OpenAI from 'openai';
import { prisma } from '@standup/db';
import {
  buildSummarizeStoryPrompt,
  generateFallbackSummary,
  StorySummarySchema,
} from '@standup/shared';
import { rankNotifyQueue } from '../queues';

const openai = new OpenAI();

export async function summarizeStoryProcessor(job: Job<{ storyId: string }>) {
  const { storyId } = job.data;
  console.log(`Summarizing story ${storyId}`);

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    include: {
      storyArticles: {
        include: { article: true },
        orderBy: { addedAt: 'desc' },
        take: 10,
      },
    },
  });

  if (!story) throw new Error(`Story ${storyId} not found`);

  const articles = story.storyArticles.map((sa) => ({
    title: sa.article.title,
    snippet: sa.article.snippet || undefined,
    publisher: sa.article.publisher || undefined,
    published_at: sa.article.publishedAt?.toISOString(),
  }));

  let summary;

  try {
    const prompt = buildSummarizeStoryPrompt(articles);

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error('Empty response from OpenAI');

    const parsed = JSON.parse(content);
    summary = StorySummarySchema.parse(parsed);
  } catch (err) {
    console.error(`LLM summarization failed for story ${storyId}:`, err);
    summary = generateFallbackSummary(articles);
  }

  // Update story with summary
  await prisma.story.update({
    where: { id: storyId },
    data: {
      whatHappened: summary.what_happened,
      directImplications: summary.direct_implications,
      openQuestions: summary.open_questions,
      confidence: summary.confidence,
      confidenceRationale: summary.confidence_rationale,
      tags: summary.tags,
      lastArticleAt: new Date(),
    },
  });

  // Queue ranking/notification
  await rankNotifyQueue.add('rank', { storyId });

  return { storyId, confidence: summary.confidence };
}
