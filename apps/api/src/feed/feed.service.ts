import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import type {
  FeedQueryParams,
  FeedResponse,
  StoryCardDTO,
} from '@standup/shared';
import { DEFAULT_FEED_LIMIT, MAX_FEED_LIMIT } from '@standup/shared';

@Injectable()
export class FeedService {
  constructor(private readonly prisma: PrismaService) {}

  async getFeed(params: FeedQueryParams): Promise<FeedResponse> {
    const limit = Math.min(params.limit || DEFAULT_FEED_LIMIT, MAX_FEED_LIMIT);

    const stories = await this.prisma.story.findMany({
      where: {
        status: 'active',
        ...(params.cursor && {
          updatedAt: { lt: new Date(params.cursor) },
        }),
      },
      orderBy: { updatedAt: 'desc' },
      take: limit + 1,
    });

    const hasMore = stories.length > limit;
    const data = stories.slice(0, limit);

    const storyCards: StoryCardDTO[] = data.map((story) => ({
      id: story.id,
      canonical_headline: story.canonicalHeadline,
      what_happened: story.whatHappened || '',
      direct_implications: (story.directImplications as string[]) || [],
      tags: (story.tags as string[]) || [],
      confidence: (story.confidence as 'low' | 'medium' | 'high') || 'low',
      article_count: story.articleCount,
      global_importance_score: story.globalImportanceScore,
      first_article_at: story.firstArticleAt?.toISOString() || '',
      last_article_at: story.lastArticleAt?.toISOString() || '',
      updated_at: story.updatedAt.toISOString(),
    }));

    return {
      data: storyCards,
      cursor: hasMore ? data[data.length - 1]?.updatedAt.toISOString() : null,
      has_more: hasMore,
    };
  }
}
