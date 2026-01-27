import type { PaginatedResponse } from './common.dto.js';
import type { StoryCardDTO } from './story.dto.js';

export interface FeedQueryParams {
  cursor?: string;
  limit?: number;
  filter?: 'all' | 'following' | 'important';
}

export type FeedResponse = PaginatedResponse<StoryCardDTO>;
