# Standup

Personalized, push-first news awareness iOS app.

## Quick Start

```bash
# Install dependencies
pnpm install

# Start local Postgres + Redis
docker-compose -f infra/docker/docker-compose.yml up -d

# Run database migrations
pnpm --filter @standup/db prisma migrate dev

# Start API
pnpm --filter @standup/api start:dev

# Start worker (in another terminal)
pnpm --filter @standup/worker start:dev
```

iOS app: Open `apps/ios/Standup.xcodeproj` in Xcode.

## Structure

```
apps/
  api/        # NestJS REST API
  worker/     # BullMQ background processors
  ios/        # SwiftUI iOS app

packages/
  db/         # Prisma schema + pgvector queries
  shared/     # DTOs, schemas, prompts
```

## Requirements

- Node.js 20+
- pnpm 9+
- Docker
- Xcode 15+ (for iOS)
