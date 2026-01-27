# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

```bash
# Install dependencies (from repo root)
pnpm install

# Start local infrastructure
docker-compose -f infra/docker/docker-compose.yml up -d

# Run database migrations
pnpm --filter @standup/db prisma migrate dev

# Start API (dev)
pnpm --filter @standup/api start:dev

# Start Worker (dev)
pnpm --filter @standup/worker start:dev

# Run all tests
pnpm test

# Build all packages
pnpm build

# Lint
pnpm lint
```

## Project Structure

Monorepo with three apps and two shared packages:

- **apps/api** - NestJS REST API serving iOS client
- **apps/worker** - BullMQ processors for RSS ingestion, clustering, summarization, notifications
- **apps/ios** - SwiftUI iOS app (Xcode project)
- **packages/db** - Prisma schema, migrations, pgvector query helpers
- **packages/shared** - DTOs, Zod schemas, prompt templates, constants

## Key Architectural Patterns

- **pgvector for clustering**: Embeddings stored in Postgres vector columns. Use `packages/db/src/vector-queries.ts` for similarity queries (raw SQL via `prisma.$queryRaw`).
- **BullMQ job chain**: `ingest-rss` → `compute-embeddings` → `cluster-articles` → `summarize-story` → `rank-notify` → `deliver-push`
- **LLM prompts**: Templates in `packages/shared/src/prompts/`. Always include fallback heuristics.
- **Auth**: Sign in with Apple (prod) or dev token bypass (local only, gated by `ALLOW_DEV_AUTH=true`).

## Database

PostgreSQL with pgvector extension. Schema in `packages/db/prisma/schema.prisma`.

Enable extension on new databases:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

## Workflow Notes

- Check in with user for external tasks (AWS setup, Apple Developer, etc.)
- Let user know when they can run in Xcode to see progress
- Explain changes before committing, wait for approval

## Git Conventions

Commit messages:
- Use conventional commits: `feat:`, `fix:`, `chore:`, `docs:`
- Keep messages short, no explanations in commit body
- No co-authored-by lines

Workflow:
1. Implement changes
2. Before committing, explain in chat: what changed, why, new patterns, where to look, alternatives considered
3. Check in with user before proceeding
4. Commit with clean conventional message

## Environment Variables

Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` - Postgres connection string
- `REDIS_URL` - Redis for BullMQ
- `OPENAI_API_KEY` - For embeddings and summarization
- `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_KEY_P8` - Push notifications
- `ALLOW_DEV_AUTH` - Set to `true` for local dev token bypass
