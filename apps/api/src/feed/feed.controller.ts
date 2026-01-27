import { Controller, Get, Query } from '@nestjs/common';
import { FeedService } from './feed.service';
import type { FeedQueryParams, FeedResponse } from '@standup/shared';

@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  async getFeed(
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @Query('filter') filter?: 'all' | 'following' | 'important',
  ): Promise<FeedResponse> {
    const params: FeedQueryParams = {
      cursor,
      limit: limit ? parseInt(limit, 10) : undefined,
      filter,
    };
    return this.feedService.getFeed(params);
  }
}
