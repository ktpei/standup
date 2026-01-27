import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { StoriesService } from './stories.service';
import type { StoryDetailDTO } from '@standup/shared';

@Controller('stories')
export class StoriesController {
  constructor(private readonly storiesService: StoriesService) {}

  @Get(':id')
  async getStory(@Param('id') id: string): Promise<StoryDetailDTO> {
    const story = await this.storiesService.getStoryById(id);
    if (!story) {
      throw new NotFoundException(`Story ${id} not found`);
    }
    return story;
  }
}
