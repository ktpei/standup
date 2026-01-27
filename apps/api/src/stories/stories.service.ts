import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import type { StoryDetailDTO, ArticleDTO } from '@standup/shared';

@Injectable()
export class StoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async getStoryById(id: string): Promise<StoryDetailDTO | null> {
    const story = await this.prisma.story.findUnique({
      where: { id },
      include: {
        storyArticles: {
          include: {
            article: true,
          },
          orderBy: { addedAt: 'desc' },
        },
      },
    });

    if (!story) {
      return null;
    }

    const articles: ArticleDTO[] = story.storyArticles.map((sa) => ({
      id: sa.article.id,
      title: sa.article.title,
      url: sa.article.url,
      publisher: sa.article.publisher,
      published_at: sa.article.publishedAt?.toISOString() || null,
    }));

    return {
      id: story.id,
      canonical_headline: story.canonicalHeadline,
      what_happened: story.whatHappened || '',
      direct_implications: (story.directImplications as string[]) || [],
      open_questions: (story.openQuestions as string[]) || null,
      tags: (story.tags as string[]) || [],
      confidence: (story.confidence as 'low' | 'medium' | 'high') || 'low',
      confidence_rationale: story.confidenceRationale || '',
      article_count: story.articleCount,
      global_importance_score: story.globalImportanceScore,
      first_article_at: story.firstArticleAt?.toISOString() || '',
      last_article_at: story.lastArticleAt?.toISOString() || '',
      updated_at: story.updatedAt.toISOString(),
      articles,
    };
  }
}
