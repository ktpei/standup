import type { StorySummary } from '../schemas/story-summary.schema.js';

const STOP_WORDS = new Set([
  'about', 'after', 'before', 'being', 'between', 'could', 'during',
  'would', 'should', 'their', 'there', 'these', 'those', 'under',
  'where', 'which', 'while', 'first', 'other',
]);

export interface ArticleInput {
  title: string;
  snippet?: string;
  publisher?: string;
  published_at?: string;
}

export function buildSummarizeStoryPrompt(articles: ArticleInput[]): string {
  const articlesText = articles
    .map(
      (a, i) =>
        `[${i + 1}] ${a.publisher ? `(${a.publisher}) ` : ''}${a.title}${
          a.snippet ? `\n    ${a.snippet}` : ''
        }`
    )
    .join('\n\n');

  return `You are a wire-service editor summarizing a news event cluster.

INPUT: ${articles.length} headlines/snippets about the same event:

${articlesText}

OUTPUT REQUIREMENTS:
1. what_happened: Exactly 1 sentence. Neutral factual core. Past tense. No sentiment, no adjectives, no speculation.

2. direct_implications: 2-4 bullet points. First-order mechanical consequences ONLY:
   - Decisions forced on specific actors
   - Constraints or requirements now in effect
   - Expectations changed for specific groups
   - Timing/deadlines established
   - Risk exposures created or removed

   DO NOT include: predictions, opinions, market speculation, advice, second-order effects.

3. open_questions: 1-3 bullets ONLY IF the cluster is vague, conflicting, or missing critical details.
   Set to null if the facts are clear.

4. confidence:
   - "high" = multiple sources agree on core facts, details consistent
   - "medium" = sources agree on event but details vary
   - "low" = sources conflict, single source, or unverified claims
   Include brief rationale (max 100 chars).

5. tags: 3-7 short tags (topic, entity names, category)

STRICT RULES:
- Never invent details not supported by multiple headlines
- Strip all sentiment, adjectives, speculation
- No predictions, no advice, no opinions
- When information is insufficient, say LESS not more
- Use exact names, numbers, dates when available
- If sources conflict, note it in open_questions

Respond with valid JSON only, matching this schema:
{
  "what_happened": "string",
  "direct_implications": ["string", "string"],
  "open_questions": ["string"] | null,
  "confidence": "low" | "medium" | "high",
  "confidence_rationale": "string",
  "tags": ["string"]
}`;
}

/**
 * Fallback heuristics when LLM fails.
 */
export function generateFallbackSummary(articles: ArticleInput[]): StorySummary {
  const words = articles
    .flatMap((a) => a.title.toLowerCase().split(/\s+/))
    .filter((w) => w.length > 4 && !STOP_WORDS.has(w));

  const wordCounts = words.reduce(
    (acc, w) => {
      acc[w] = (acc[w] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const tags = Object.entries(wordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);

  const headline = articles[0]?.title || 'News event reported';

  return {
    what_happened: headline.endsWith('.') ? headline : `${headline}.`,
    direct_implications: [
      'Details are still emerging.',
      'Further updates expected.',
    ],
    open_questions: ['What are the specific details and timeline?'],
    confidence: 'low',
    confidence_rationale: 'Fallback: LLM summarization unavailable',
    tags: tags.length >= 3 ? tags : ['news', 'developing', 'update'],
  };
}
