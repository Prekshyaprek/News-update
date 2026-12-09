export type NewsSection = 'nepal' | 'international';

export type NepalCategory =
  | 'Politics'
  | 'Government Updates'
  | 'Law & Gazette'
  | 'Parliament & Judiciary'
  | 'Economy'
  | 'Society'
  | 'Sports';

export type InternationalCategory =
  | 'World & Geopolitics'
  | 'International Law'
  | 'Practice & Courts'
  | 'World Power'
  | 'Tech'
  | 'Business'
  | 'Interesting News';

export type NewsCategory = NepalCategory | InternationalCategory;

export const NEPAL_CATEGORIES: NepalCategory[] = [
  'Parliament & Judiciary',
  'Law & Gazette',
  'Government Updates',
  'Politics',
  'Economy',
  'Society',
  'Sports',
];

export const INTERNATIONAL_CATEGORIES: InternationalCategory[] = [
  'World & Geopolitics',
  'International Law',
  'Practice & Courts',
  'World Power',
  'Tech',
  'Business',
  'Interesting News',
];

export interface NewsArticle {
  id: string;
  title: string;
  titleNe?: string;
  summary: string;
  body: string;
  section: NewsSection;
  category: NewsCategory;
  sourceName: string;
  sourceUrl?: string;
  author?: string;
  language: 'en' | 'ne' | 'bilingual';
  publishedAt: string;
  readTimeMinutes: number;
  isManual: boolean;
  isTopFifteen: boolean;
  topFifteenRank?: number;
  isBreaking: boolean;
  academicTakeaway?: string;
  legalReference?: string;
  imageUrl?: string;
  viewCount?: number;
  popularityScore?: number;
  judicialScore?: number;
}

export interface RssFeedSource {
  id: string;
  name: string;
  url: string;
  section: NewsSection;
  defaultCategory: NewsCategory;
  language: 'en' | 'ne';
  enabled: boolean;
  lastFetchedAt?: string;
  lastStatus?: 'ok' | 'error' | 'pending';
  lastError?: string;
  lastCount?: number;
}

export interface SyncMeta {
  lastSyncedAt: string | null;
  nextSyncAt: string | null;
  topFifteenUpdatedAt?: string | null;
  syncIntervalMinutes: number;
  isSyncing: boolean;
  totalArticles: number;
}

export interface StudyNote {
  id: string;
  articleId: string;
  articleTitle: string;
  section: NewsSection;
  category: NewsCategory;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
  relatedArticleId?: string;
}

export interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
}
