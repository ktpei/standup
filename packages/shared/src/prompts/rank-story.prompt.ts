import type { RankResult } from '../schemas/rank-result.schema.js';

export interface StoryInput {
  what_happened: string;
  direct_implications: string[];
  tags: string[];
  confidence: string;
  article_count: number;
}

export interface UserInterestInput {
  type: string;
  value: string;
  weight: number;
}

export interface UserSettingsInput {
  impact_threshold: 'critical' | 'important' | 'broad';
}

export function buildRankStoryPrompt(
  story: StoryInput,
  userInterests: UserInterestInput[],
  userSettings: UserSettingsInput
): string {
  const interestsText = userInterests
    .map((i) => `- ${i.type}: "${i.value}" (weight: ${i.weight})`)
    .join('\n');

  const thresholdDescription =
    userSettings.impact_threshold === 'critical'
      ? 'Only major events'
      : userSettings.impact_threshold === 'important'
        ? 'Important events'
        : 'Broad awareness';

  return `You are ranking a news story for push notification priority.

STORY:
- What happened: ${story.what_happened}
- Implications: ${story.direct_implications.map((i) => `• ${i}`).join('\n')}
- Tags: ${story.tags.join(', ')}
- Confidence: ${story.confidence}
- Article count: ${story.article_count}

USER INTERESTS:
${interestsText || '(No specific interests set)'}

USER THRESHOLD: ${thresholdDescription}

SCORING GUIDELINES:

global_importance (0-1):
- 0.9-1.0: Major global events (wars, market crashes, major policy shifts)
- 0.7-0.9: Significant national/industry events
- 0.5-0.7: Notable news with limited scope
- 0.3-0.5: Routine updates, minor developments
- 0.0-0.3: Trivial, local, or low-impact

personal_relevance (0-1):
- 0.9-1.0: Directly mentions user's interests
- 0.7-0.9: Strongly related to interests
- 0.4-0.7: Tangentially related
- 0.0-0.4: Not related to stated interests

bucket:
- notify_now: global_importance >= 0.7 AND (personal_relevance >= 0.5 OR importance >= 0.9)
- soon: (global_importance >= 0.5 AND personal_relevance >= 0.4) OR global_importance >= 0.8
- digest: global_importance >= 0.3 OR personal_relevance >= 0.3
- ignore: Neither important nor relevant

Respond with valid JSON only:
{
  "global_importance": number,
  "importance_reason": "string",
  "personal_relevance": number,
  "relevance_reason": "string",
  "bucket": "notify_now" | "soon" | "digest" | "ignore",
  "bucket_reason": "string"
}`;
}

/**
 * Fallback heuristics when LLM fails.
 */
export function generateFallbackRank(
  story: { tags: string[]; article_count: number; confidence: string },
  userInterests: Array<{ value: string; weight: number }>
): RankResult {
  const storyTagsLower = story.tags.map((t) => t.toLowerCase());
  const matchingInterests = userInterests.filter((i) =>
    storyTagsLower.some((tag) => tag.includes(i.value.toLowerCase()))
  );

  const relevance =
    matchingInterests.length > 0
      ? Math.min(
          0.8,
          matchingInterests.reduce((sum, i) => sum + i.weight * 0.3, 0.2)
        )
      : 0.1;

  const importance = Math.min(0.8, 0.3 + story.article_count * 0.05);

  let bucket: RankResult['bucket'] = 'digest';
  if (importance >= 0.7 && relevance >= 0.5) bucket = 'notify_now';
  else if (importance >= 0.5 || relevance >= 0.4) bucket = 'soon';
  else if (importance < 0.3 && relevance < 0.2) bucket = 'ignore';

  return {
    global_importance: importance,
    importance_reason: `Based on ${story.article_count} articles`,
    personal_relevance: relevance,
    relevance_reason:
      matchingInterests.length > 0
        ? `Matches: ${matchingInterests.map((i) => i.value).join(', ')}`
        : 'No direct interest match',
    bucket,
    bucket_reason: 'Fallback heuristic ranking',
  };
}
