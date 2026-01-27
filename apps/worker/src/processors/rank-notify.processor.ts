import { Job } from 'bullmq';
import OpenAI from 'openai';
import { prisma } from '@standup/db';
import {
  buildRankStoryPrompt,
  generateFallbackRank,
  RankResultSchema,
} from '@standup/shared';

const openai = new OpenAI();

export async function rankNotifyProcessor(job: Job<{ storyId: string }>) {
  const { storyId } = job.data;
  console.log(`Ranking story ${storyId}`);

  const story = await prisma.story.findUnique({
    where: { id: storyId },
  });

  if (!story) throw new Error(`Story ${storyId} not found`);

  // For V1, rank globally without user context
  // In V1.1, we'll iterate over users with matching interests

  let rankResult;

  try {
    const storyInput = {
      what_happened: story.whatHappened || '',
      direct_implications: (story.directImplications as string[]) || [],
      tags: (story.tags as string[]) || [],
      confidence: story.confidence || 'low',
      article_count: story.articleCount,
    };

    // V1: No user interests yet, use empty array
    const prompt = buildRankStoryPrompt(storyInput, [], { impact_threshold: 'important' });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error('Empty response from OpenAI');

    const parsed = JSON.parse(content);
    rankResult = RankResultSchema.parse(parsed);
  } catch (err) {
    console.error(`LLM ranking failed for story ${storyId}:`, err);
    rankResult = generateFallbackRank(
      {
        tags: (story.tags as string[]) || [],
        article_count: story.articleCount,
        confidence: story.confidence || 'low',
      },
      []
    );
  }

  // Update story with importance score
  await prisma.story.update({
    where: { id: storyId },
    data: {
      globalImportanceScore: rankResult.global_importance,
    },
  });

  // V1: Just log the notification decision
  // V1.1: Actually send push notifications
  console.log(`Story ${storyId} ranked: ${rankResult.bucket} (importance: ${rankResult.global_importance})`);

  return {
    storyId,
    bucket: rankResult.bucket,
    importance: rankResult.global_importance,
  };
}
