import { prisma } from '@standup/db';

const DEFAULT_SOURCES = [
  {
    name: 'Google News - Top Stories',
    url: 'https://news.google.com/rss',
    sourceType: 'google_news',
    category: 'general',
  },
  {
    name: 'Google News - World',
    url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtVnVHZ0pWVXlnQVAB',
    sourceType: 'google_news',
    category: 'world',
  },
  {
    name: 'Google News - Business',
    url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB',
    sourceType: 'google_news',
    category: 'business',
  },
  {
    name: 'Google News - Technology',
    url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB',
    sourceType: 'google_news',
    category: 'technology',
  },
];

async function seed() {
  console.log('Seeding RSS sources...');

  for (const source of DEFAULT_SOURCES) {
    await prisma.source.upsert({
      where: { url: source.url },
      update: {},
      create: source,
    });
    console.log(`  Added: ${source.name}`);
  }

  console.log('Done!');
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
