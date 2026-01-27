import { Module } from '@nestjs/common';
import { PrismaService } from './common/prisma.service';
import { HealthController } from './health/health.controller';
import { FeedModule } from './feed/feed.module';
import { StoriesModule } from './stories/stories.module';

@Module({
  imports: [FeedModule, StoriesModule],
  controllers: [HealthController],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
