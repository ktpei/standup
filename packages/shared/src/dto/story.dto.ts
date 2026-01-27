export interface StoryCardDTO {
  id: string;
  canonical_headline: string;
  what_happened: string;
  direct_implications: string[];
  tags: string[];
  confidence: 'low' | 'medium' | 'high';
  article_count: number;
  global_importance_score: number;
  first_article_at: string;
  last_article_at: string;
  updated_at: string;
}

export interface ArticleDTO {
  id: string;
  title: string;
  url: string;
  publisher: string | null;
  published_at: string | null;
}

export interface StoryDetailDTO extends StoryCardDTO {
  open_questions: string[] | null;
  confidence_rationale: string;
  articles: ArticleDTO[];
}
