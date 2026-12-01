import crypto from 'crypto';
import express, {type Express, Router} from 'express';
import {
  INTERNATIONAL_CATEGORIES,
  NEPAL_CATEGORIES,
  type DailyQuizQuestion,
  type NewsArticle,
  type NewsCategory,
  type NewsSection,
} from '../src/types/news.ts';
import {
  claimFirstAdminPasscode,
  isAdminConfigured,
  issueSessionToken,
  requireAdminAuth,
  verifyAdminPasscode,
} from './auth.ts';
import {recalculateTopFifteen, runRssSync, validatePublicHttpUrl} from './rssService.ts';
import {loadStore, saveStore} from './store.ts';

const STALE_SYNC_MS = 55 * 60 * 1000;
let lastManualSyncAt = 0;

function isValidSection(val: unknown): val is NewsSection {
  return val === 'nepal' || val === 'international';
}

function isValidCategory(section: NewsSection, val: unknown): val is NewsCategory {
  if (typeof val !== 'string') return false;
  return section === 'nepal'
    ? (NEPAL_CATEGORIES as string[]).includes(val)
    : (INTERNATIONAL_CATEGORIES as string[]).includes(val);
}

function generateQuizFromArticles(articles: NewsArticle[]): DailyQuizQuestion[] {
  const pool = articles.slice(0, 40);
  if (pool.length < 3) return [];

  const questions: DailyQuizQuestion[] = [];
  const usedIds = new Set<string>();

  for (const article of pool) {
    if (questions.length >= 5) break;
    if (usedIds.has(article.id)) continue;
    usedIds.add(article.id);

    const sameSectionCats =
      article.section === 'nepal' ? [...NEPAL_CATEGORIES] : [...INTERNATIONAL_CATEGORIES];

    const distractors = sameSectionCats.filter((c) => c !== article.category).slice(0, 3);
    const options = [article.category, ...distractors];
    const seed = article.id.charCodeAt(article.id.length - 1) % options.length;
    const rotated = [...options.slice(seed), ...options.slice(0, seed)];
    const correctIndex = rotated.indexOf(article.category);

    const sectionLabel = article.section === 'nepal' ? 'Nepal National Desk' : 'International Desk';
    questions.push({
      id: `quiz-${article.id}`,
      prompt: `From today's ${sectionLabel} (${article.sourceName}), which editorial desk best classifies: "${article.title}"?`,
      options: rotated,
      correctIndex,
      explanation: article.academicTakeaway || `Published under ${article.category} by ${article.sourceName}.`,
      category: article.category,
      relatedArticleId: article.id,
    });
  }

  return questions;
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  const api = Router();

  api.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  api.get('/news', async (req, res) => {
    try {
      let store = await loadStore();
      const lastSyncTime = store.syncMeta.lastSyncedAt
        ? new Date(store.syncMeta.lastSyncedAt).getTime()
        : 0;
      const isStale = !lastSyncTime || Date.now() - lastSyncTime > STALE_SYNC_MS;

      if (store.articles.length === 0 || isStale) {
        await Promise.race([
          runRssSync(4200),
          new Promise<void>((resolve) => setTimeout(resolve, 6500)),
        ]);
        store = await loadStore();
      }

      const section = typeof req.query.section === 'string' ? req.query.section : 'all';
      const category = typeof req.query.category === 'string' ? req.query.category : 'all';
      const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let filtered = store.articles;
      if (section === 'nepal' || section === 'international') {
        filtered = filtered.filter((a) => a.section === section);
      }
      if (category !== 'all') {
        filtered = filtered.filter((a) => a.category === category);
      }
      if (query) {
        filtered = filtered.filter(
          (a) =>
            a.title.toLowerCase().includes(query) ||
            (a.titleNe && a.titleNe.toLowerCase().includes(query)) ||
            a.summary.toLowerCase().includes(query) ||
            a.sourceName.toLowerCase().includes(query) ||
            a.category.toLowerCase().includes(query),
        );
      }

      const topFifteen = store.articles
        .filter((a) => a.isTopFifteen)
        .sort((a, b) => (a.topFifteenRank ?? 99) - (b.topFifteenRank ?? 99))
        .slice(0, 15);

      const breaking = store.articles
        .filter((a) => a.isBreaking || a.isTopFifteen)
        .slice(0, 10)
        .map((a) => ({
          id: a.id,
          title: a.title,
          section: a.section,
          sourceName: a.sourceName,
        }));

      res.json({
        articles: filtered,
        topFifteen,
        breaking,
        syncMeta: store.syncMeta,
        feeds: store.feeds,
      });
    } catch (err) {
      console.error('Error in GET /api/news:', err);
      res.status(500).json({error: 'Unable to load news edition.'});
    }
  });

  api.get('/quiz', async (_req, res) => {
    try {
      const store = await loadStore();
      const questions = generateQuizFromArticles(store.articles);
      res.json({questions});
    } catch {
      res.json({questions: []});
    }
  });

  api.post('/sync', async (_req, res) => {
    try {
      const now = Date.now();
      if (now - lastManualSyncAt < 10_000) {
        const store = await loadStore();
        res.json({
          added: 0,
          total: store.articles.length,
          syncMeta: store.syncMeta,
          feeds: store.feeds,
          throttled: true,
        });
        return;
      }
      lastManualSyncAt = now;
      const summary = await Promise.race([
        runRssSync(4200),
        new Promise<{added: number; total: number}>((resolve) =>
          setTimeout(() => resolve({added: 0, total: 0}), 7000),
        ),
      ]);
      const store = await loadStore();
      res.json({
        ...summary,
        total: store.articles.length,
        syncMeta: store.syncMeta,
        feeds: store.feeds,
      });
    } catch (err) {
      console.error('Error in POST /api/sync:', err);
      res.status(500).json({error: 'RSS sync failed.'});
    }
  });

  // --- Auth Routes ---
  api.get('/auth/status', async (_req, res) => {
    const status = await isAdminConfigured();
    res.json(status);
  });

  api.post('/auth/setup', async (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({error: 'Passcode must be at least 6 characters.'});
      return;
    }
    const ok = await claimFirstAdminPasscode(passcode);
    if (!ok) {
      res.status(409).json({error: 'Admin passcode is already configured.'});
      return;
    }
    const token = await issueSessionToken();
    res.status(201).json({token});
  });

  api.post('/auth/login', async (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({error: 'Passcode is required.'});
      return;
    }
    const valid = await verifyAdminPasscode(passcode);
    if (!valid) {
      res.status(401).json({error: 'Invalid passcode.'});
      return;
    }
    const token = await issueSessionToken();
    res.json({token});
  });

  // --- Protected Studio Routes ---
  api.post('/articles', requireAdminAuth, async (req, res) => {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const articleBody = typeof body.body === 'string' ? body.body.trim() : '';
    const section = body.section;
    const category = body.category;

    if (!title || title.length > 240) {
      res.status(400).json({error: 'A concise headline (1–240 characters) is required.'});
      return;
    }
    if (!isValidSection(section) || !isValidCategory(section, category)) {
      res.status(400).json({error: 'Valid section and category are required.'});
      return;
    }
    if (!summary && !articleBody) {
      res.status(400).json({error: 'Provide a summary or article body.'});
      return;
    }

    const sourceUrl =
      typeof body.sourceUrl === 'string' && /^https?:\/\//i.test(body.sourceUrl.trim())
        ? body.sourceUrl.trim()
        : undefined;

    const fullText = articleBody || summary;
    const words = fullText.split(/\s+/).filter(Boolean).length;
    const newArticle: NewsArticle = {
      id: `manual-${crypto.randomUUID().slice(0, 10)}`,
      title,
      titleNe: typeof body.titleNe === 'string' && body.titleNe.trim() ? body.titleNe.trim() : undefined,
      summary: summary || (fullText.length > 240 ? `${fullText.slice(0, 237)}...` : fullText),
      body: fullText,
      section,
      category,
      sourceName:
        typeof body.sourceName === 'string' && body.sourceName.trim()
          ? body.sourceName.trim()
          : 'Editorial Desk',
      sourceUrl,
      author:
        typeof body.author === 'string' && body.author.trim() ? body.author.trim() : 'Personal Desk',
      language:
        body.language === 'ne' || body.language === 'bilingual' || body.language === 'en'
          ? body.language
          : /[\u0900-\u097F]/.test(title)
            ? 'ne'
            : 'en',
      publishedAt: new Date().toISOString(),
      readTimeMinutes: Math.max(1, Math.ceil(words / 180)),
      isManual: true,
      isTopFifteen: Boolean(body.isTopFifteen),
      isBreaking: Boolean(body.isBreaking),
      academicTakeaway:
        typeof body.academicTakeaway === 'string' && body.academicTakeaway.trim()
          ? body.academicTakeaway.trim()
          : undefined,
      legalReference:
        typeof body.legalReference === 'string' && body.legalReference.trim()
          ? body.legalReference.trim()
          : undefined,
    };

    const store = await loadStore();
    store.articles.unshift(newArticle);
    await saveStore(store);
    await recalculateTopFifteen();
    res.status(201).json({article: newArticle});
  });

  api.put('/articles/:id', requireAdminAuth, async (req, res) => {
    const store = await loadStore();
    const idx = store.articles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({error: 'Article not found.'});
      return;
    }

    const existing = store.articles[idx];
    const body = req.body || {};

    const nextSection = isValidSection(body.section) ? body.section : existing.section;
    const nextCategory = isValidCategory(nextSection, body.category)
      ? body.category
      : existing.category;

    const updated: NewsArticle = {
      ...existing,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title,
      titleNe: typeof body.titleNe === 'string' ? body.titleNe.trim() || undefined : existing.titleNe,
      summary:
        typeof body.summary === 'string' && body.summary.trim() ? body.summary.trim() : existing.summary,
      body: typeof body.body === 'string' && body.body.trim() ? body.body.trim() : existing.body,
      section: nextSection,
      category: nextCategory,
      isTopFifteen:
        typeof body.isTopFifteen === 'boolean' ? body.isTopFifteen : existing.isTopFifteen,
      isBreaking: typeof body.isBreaking === 'boolean' ? body.isBreaking : existing.isBreaking,
      academicTakeaway:
        typeof body.academicTakeaway === 'string'
          ? body.academicTakeaway.trim() || undefined
          : existing.academicTakeaway,
      legalReference:
        typeof body.legalReference === 'string'
          ? body.legalReference.trim() || undefined
          : existing.legalReference,
    };

    store.articles[idx] = updated;
    await saveStore(store);
    await recalculateTopFifteen();
    res.json({article: updated});
  });

  api.delete('/articles/:id', requireAdminAuth, async (req, res) => {
    const store = await loadStore();
    const prevLen = store.articles.length;
    store.articles = store.articles.filter((a) => a.id !== req.params.id);
    if (store.articles.length === prevLen) {
      res.status(404).json({error: 'Article not found.'});
      return;
    }
    await saveStore(store);
    await recalculateTopFifteen();
    res.json({deleted: true});
  });

  api.post('/feeds', requireAdminAuth, async (req, res) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const section = body.section;
    const defaultCategory = body.defaultCategory;
    const language: 'en' | 'ne' = body.language === 'ne' ? 'ne' : 'en';

    if (!name || !rawUrl) {
      res.status(400).json({error: 'Feed name and RSS URL are required.'});
      return;
    }
    if (!isValidSection(section) || !isValidCategory(section, defaultCategory)) {
      res.status(400).json({error: 'Valid section and default category are required.'});
      return;
    }

    const urlCheck = await validatePublicHttpUrl(rawUrl);
    if (!urlCheck.ok) {
      res.status(400).json({error: urlCheck.reason});
      return;
    }

    const store = await loadStore();
    const duplicate = store.feeds.some(
      (f) => f.url.toLowerCase() === urlCheck.url.toString().toLowerCase(),
    );
    if (duplicate) {
      res.status(409).json({error: 'This RSS feed URL is already registered.'});
      return;
    }

    const newFeed = {
      id: `feed-${crypto.randomUUID().slice(0, 8)}`,
      name,
      url: urlCheck.url.toString(),
      section,
      defaultCategory,
      language,
      enabled: true,
      lastStatus: 'pending' as const,
    };

    store.feeds.push(newFeed);
    await saveStore(store);
    res.status(201).json({feed: newFeed});
  });

  api.patch('/feeds/:id', requireAdminAuth, async (req, res) => {
    const store = await loadStore();
    const feed = store.feeds.find((f) => f.id === req.params.id);
    if (!feed) {
      res.status(404).json({error: 'Feed not found.'});
      return;
    }
    if (typeof req.body?.enabled === 'boolean') {
      feed.enabled = req.body.enabled;
    }
    await saveStore(store);
    res.json({feed});
  });

  api.delete('/feeds/:id', requireAdminAuth, async (req, res) => {
    const store = await loadStore();
    const before = store.feeds.length;
    store.feeds = store.feeds.filter((f) => f.id !== req.params.id);
    if (store.feeds.length === before) {
      res.status(404).json({error: 'Feed not found.'});
      return;
    }
    await saveStore(store);
    res.json({deleted: true});
  });

  // Mount at both standard /api and Netlify function base path
  app.use('/api', api);
  app.use('/.netlify/functions/api', api);

  return app;
}
