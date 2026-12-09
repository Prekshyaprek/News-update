import fs from 'fs';
import path from 'path';
import {getStore} from '@netlify/blobs';
import type {NewsArticle, RssFeedSource, SyncMeta} from '../src/types/news.ts';

export interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface PersistedStore {
  articles: NewsArticle[];
  feeds: RssFeedSource[];
  syncMeta: SyncMeta;
  adminCredential: AdminCredential | null;
  sessionSecret?: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const NETLIFY_STORE_NAME = 'prek-news-store';
const NETLIFY_BLOB_KEY = 'dispatch-state';

export const DEFAULT_FEEDS: RssFeedSource[] = [
  // --- Nepali National News Channels (Devanagari Headings) ---
  {
    id: 'feed-onlinekhabar-np',
    name: 'अनलाइनखबर (OnlineKhabar)',
    url: 'https://www.onlinekhabar.com/feed',
    section: 'nepal',
    defaultCategory: 'Politics',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-setopati-np',
    name: 'सेतोपाटी (Setopati)',
    url: 'https://www.setopati.com/feed',
    section: 'nepal',
    defaultCategory: 'Government Updates',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-ratopati-np',
    name: 'रातोपाटी (Ratopati)',
    url: 'https://www.ratopati.com/feed',
    section: 'nepal',
    defaultCategory: 'Politics',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-gorkhapatra-np',
    name: 'गोरखापत्र (Gorkhapatra)',
    url: 'https://gorkhapatraonline.com/rss',
    section: 'nepal',
    defaultCategory: 'Government Updates',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-annapurna-np',
    name: 'अन्नपूर्ण पोस्ट (Annapurna)',
    url: 'https://annapurnapost.com/rss',
    section: 'nepal',
    defaultCategory: 'Politics',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-khabarhub-np',
    name: 'खबरहब (Khabarhub)',
    url: 'https://www.khabarhub.com/feed',
    section: 'nepal',
    defaultCategory: 'Society',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-nepalkhabar-np',
    name: 'नेपालखबर (Nepalkhabar)',
    url: 'https://nepalkhabar.com/feed',
    section: 'nepal',
    defaultCategory: 'Economy',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-baahrakhari-np',
    name: 'बाह्रखरी (Baahrakhari)',
    url: 'https://baahrakhari.com/feed',
    section: 'nepal',
    defaultCategory: 'Law & Gazette',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-shilapatra-np',
    name: 'शिलापत्र (Shilapatra)',
    url: 'https://shilapatra.com/feed',
    section: 'nepal',
    defaultCategory: 'Parliament & Judiciary',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-imagekhabar-np',
    name: 'इमेजखबर (Imagekhabar)',
    url: 'https://www.imagekhabar.com/feed/',
    section: 'nepal',
    defaultCategory: 'Society',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-bbc-nepali',
    name: 'बीबीसी नेपाली (BBC Nepali)',
    url: 'https://feeds.bbci.co.uk/nepali/rss.xml',
    section: 'nepal',
    defaultCategory: 'Politics',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-khabarhub-politics',
    name: 'खबरहब राजनीति (Khabarhub Politics)',
    url: 'https://www.khabarhub.com/category/politics/feed/',
    section: 'nepal',
    defaultCategory: 'Politics',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-nayapatrika-np',
    name: 'नयाँ पत्रिका (Naya Patrika)',
    url: 'https://www.nayapatrikadaily.com/feed',
    section: 'nepal',
    defaultCategory: 'Parliament & Judiciary',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-himalkhabar-np',
    name: 'हिमालखबर (Himal Khabar)',
    url: 'https://www.himalkhabar.com/feed',
    section: 'nepal',
    defaultCategory: 'Government Updates',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-nepalpress-np',
    name: 'नेपाल प्रेस (Nepal Press)',
    url: 'https://www.nepalpress.com/feed/',
    section: 'nepal',
    defaultCategory: 'Law & Gazette',
    language: 'ne',
    enabled: true,
    lastStatus: 'pending',
  },

  // --- Diverse International, Geopolitics & Law News Channels (English) ---
  {
    id: 'feed-bbc-world',
    name: 'BBC World News',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-aljazeera',
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    section: 'international',
    defaultCategory: 'World Power',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-guardian-world',
    name: 'The Guardian World',
    url: 'https://www.theguardian.com/world/rss',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-dw-world',
    name: 'DW World',
    url: 'https://rss.dw.com/rdf/rss-en-world',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-france24',
    name: 'France 24',
    url: 'https://www.france24.com/en/rss',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-nyt-world',
    name: 'New York Times World',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    section: 'international',
    defaultCategory: 'World Power',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-npr-world',
    name: 'NPR World',
    url: 'https://feeds.npr.org/1004/rss.xml',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-pbs-world',
    name: 'PBS NewsHour World',
    url: 'https://www.pbs.org/newshour/feeds/rss/world',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-thediplomat',
    name: 'The Diplomat',
    url: 'https://thediplomat.com/feed/',
    section: 'international',
    defaultCategory: 'World Power',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-foreignpolicy',
    name: 'Foreign Policy',
    url: 'https://foreignpolicy.com/feed/',
    section: 'international',
    defaultCategory: 'World Power',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-scmp-world',
    name: 'South China Morning Post',
    url: 'https://www.scmp.com/rss/91/feed',
    section: 'international',
    defaultCategory: 'World & Geopolitics',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-ejiltalk',
    name: 'EJIL: Talk! (Intl Law)',
    url: 'https://www.ejiltalk.org/feed/',
    section: 'international',
    defaultCategory: 'International Law',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-opiniojuris',
    name: 'Opinio Juris',
    url: 'https://opiniojuris.org/feed/',
    section: 'international',
    defaultCategory: 'Practice & Courts',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-un-law',
    name: 'UN News — Law & Justice',
    url: 'https://news.un.org/feed/subscribe/en/news/topic/law-and-crime-prevention/feed/rss.xml',
    section: 'international',
    defaultCategory: 'Practice & Courts',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
  {
    id: 'feed-arstechnica',
    name: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    section: 'international',
    defaultCategory: 'Tech',
    language: 'en',
    enabled: true,
    lastStatus: 'pending',
  },
];

export function createDefaultStore(): PersistedStore {
  return {
    articles: [],
    feeds: DEFAULT_FEEDS.map((f) => ({...f})),
    syncMeta: {
      lastSyncedAt: null,
      nextSyncAt: null,
      topFifteenUpdatedAt: null,
      syncIntervalMinutes: 60,
      isSyncing: false,
      totalArticles: 0,
    },
    adminCredential: null,
  };
}

const NEW_JUDICIAL_FEED_IDS = new Set([
  'feed-khabarhub-politics',
  'feed-nayapatrika-np',
  'feed-himalkhabar-np',
  'feed-nepalpress-np',
]);

function normalizeParsedStore(parsed: Partial<PersistedStore> | null | undefined): PersistedStore {
  const defaults = createDefaultStore();
  if (!parsed || typeof parsed !== 'object') return defaults;
  let feeds =
    Array.isArray(parsed.feeds) && parsed.feeds.length > 0 ? [...parsed.feeds] : defaults.feeds;
  const existingIds = new Set(feeds.map((f) => f.id));
  for (const df of defaults.feeds) {
    if (NEW_JUDICIAL_FEED_IDS.has(df.id) && !existingIds.has(df.id)) {
      feeds.push({...df});
    }
  }
  return {
    articles: Array.isArray(parsed.articles) ? parsed.articles : [],
    feeds,
    syncMeta: {
      ...defaults.syncMeta,
      ...(parsed.syncMeta || {}),
      isSyncing: false,
    },
    adminCredential: parsed.adminCredential ?? null,
    sessionSecret: typeof parsed.sessionSecret === 'string' ? parsed.sessionSecret : undefined,
  };
}

function hasNetlifyBlobsContext(): boolean {
  const netlifyGlobal = (
    globalThis as {Netlify?: {env?: {get?: (key: string) => string | undefined}}}
  ).Netlify;
  return Boolean(
    globalThis.netlifyBlobsContext ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      netlifyGlobal?.env?.get?.('NETLIFY_BLOBS_CONTEXT'),
  );
}

function isServerlessEnv(): boolean {
  return Boolean(
    hasNetlifyBlobsContext() ||
      (globalThis as Record<string, unknown>).Netlify ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.AWS_EXECUTION_ENV,
  );
}

let memoryCachedStore: PersistedStore | null = null;

export async function loadStore(): Promise<PersistedStore> {
  if (hasNetlifyBlobsContext()) {
    try {
      const blobStore = getStore(NETLIFY_STORE_NAME);
      const parsed = (await blobStore.get(NETLIFY_BLOB_KEY, {
        type: 'json',
      })) as Partial<PersistedStore> | null;
      if (parsed) {
        const normalized = normalizeParsedStore(parsed);
        memoryCachedStore = normalized;
        return normalized;
      }
      if (memoryCachedStore) return memoryCachedStore;
      memoryCachedStore = createDefaultStore();
      return memoryCachedStore;
    } catch (err) {
      console.error('Netlify Blobs read error, using memory/default store:', err);
      if (memoryCachedStore) return memoryCachedStore;
      memoryCachedStore = createDefaultStore();
      return memoryCachedStore;
    }
  }

  if (isServerlessEnv()) {
    if (!memoryCachedStore) {
      memoryCachedStore = createDefaultStore();
    }
    return memoryCachedStore;
  }

  if (memoryCachedStore) return memoryCachedStore;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }

    if (!fs.existsSync(STORE_PATH)) {
      memoryCachedStore = createDefaultStore();
      await saveStore(memoryCachedStore);
      return memoryCachedStore;
    }

    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    memoryCachedStore = normalizeParsedStore(parsed);
    return memoryCachedStore;
  } catch (err) {
    console.error('Local store read error, using memory fallback:', err);
    memoryCachedStore = createDefaultStore();
    return memoryCachedStore;
  }
}

export async function saveStore(store: PersistedStore): Promise<void> {
  store.syncMeta.totalArticles = store.articles.length;
  memoryCachedStore = store;

  if (hasNetlifyBlobsContext()) {
    try {
      const blobStore = getStore(NETLIFY_STORE_NAME);
      await blobStore.setJSON(NETLIFY_BLOB_KEY, store);
    } catch (err) {
      console.error('Netlify Blobs write error (kept in memory):', err);
    }
    return;
  }

  if (isServerlessEnv()) {
    return;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Local store write error (kept in memory):', err);
  }
}
