# Standup

Personalized, push-first news awareness app. Stay informed without diving deep.

## Vision

Help busy users stay aware of important events through clustered, summarized news stories with smart push notifications. Think Google News clusters + MorningBrew tone + personalized relevance.

## Current Status

**Milestone:** M0 Walking Skeleton

| Component | Status |
|-----------|--------|
| Monorepo (pnpm + turbo) | Done |
| packages/db (Prisma + pgvector) | Done |
| packages/shared (DTOs, prompts) | Done |
| apps/api (NestJS) | Done |
| apps/worker (BullMQ) | Done |
| apps/ios (SwiftUI) | Done |
| Local infra test | Pending |
| End-to-end test | Pending |

**Next steps:**
1. User: Add Swift files to Xcode project
2. User: Run docker-compose + pnpm install
3. Test API locally
4. Test iOS against local API

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        iOS App                              │
│                  FeedView → StoryDetailView                 │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST API
┌─────────────────────────▼───────────────────────────────────┐
│                     apps/api (NestJS)                       │
│              /feed  /stories/:id  /auth  /interests         │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                   PostgreSQL + pgvector                     │
│         articles, stories, users, embeddings                │
└─────────────────────────▲───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                   apps/worker (BullMQ)                      │
│  ingest-rss → embed → cluster → summarize → rank → push    │
└─────────────────────────┬───────────────────────────────────┘
                          │
                    Redis (queues)
```

## Key Decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Backend framework | NestJS | TypeScript, good DI, scales well |
| ORM | Prisma | Type-safe, good DX, migrations |
| Vectors | pgvector (exact) | Simple for V1, no ANN index needed yet |
| Queue | BullMQ + Redis | Reliable, good monitoring, job chaining |
| API style | REST JSON | Simpler than GraphQL for this use case |
| Auth | Sign in with Apple | iOS-first, privacy-focused |
| iOS | SwiftUI + async/await | Modern, declarative |

## API Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| /health | GET | Health check |
| /v1/feed | GET | Paginated story feed |
| /v1/stories/:id | GET | Story detail + articles |
| /v1/auth/apple | POST | Exchange Apple token for JWT |
| /v1/interests | GET/POST | User interests |
| /v1/device-tokens | POST | Register push token |
| /v1/feedback | POST | More/less like this |
| /v1/me/settings | GET/PATCH | User preferences |

## External Tasks (User)

**Now:**
- [ ] Install pnpm: `npm install -g pnpm`
- [ ] Install Docker Desktop
- [ ] Add Swift files to Xcode (Models/, Services/, Views/)

**M3 (Auth):**
- [ ] Apple Developer account
- [ ] Create App ID with Sign in with Apple
- [ ] Create APNs key (.p8 file)

**M4 (Prod):**
- [ ] AWS account
- [ ] RDS Postgres instance
- [ ] ElastiCache Redis
- [ ] ECS Fargate setup

## Milestones

| Milestone | Goal | Status |
|-----------|------|--------|
| M0 | Walking skeleton: RSS → Story → iOS | In progress |
| M1 | Real clustering + LLM summaries | Pending |
| M2 | Push notifications | Pending |
| M3 | Auth + personalization | Pending |
| M4 | AWS deployment | Pending |

## Deferred (V2+)

- HNSW index for ANN similarity search
- Digest mode (batch notifications)
- Analytics dashboard
- Multiple users / team features
- Investment tracking layer
- Web app
