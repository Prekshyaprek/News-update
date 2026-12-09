import crypto from 'crypto';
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
  verifyAdminPasscode,
  verifyBearerAuth,
} from './auth.ts';
import {
  assignDailyTopFifteen,
  evaluateNepalJudicialRelevance,
  recalculateTopFifteen,
  runRssSync,
  validatePublicHttpUrl,
} from './rssService.ts';
import {loadStore, saveStore} from './store.ts';

const STALE_SYNC_MS = 15 * 1000;
const MAX_JSON_BODY_BYTES = 1024 * 1024;
let lastManualSyncAt = 0;

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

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
      explanation:
        article.academicTakeaway || `Published under ${article.category} by ${article.sourceName}.`,
      category: article.category,
      relatedArticleId: article.id,
    });
  }

  return questions;
}

async function parseJsonBody(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (!raw) return {};
  if (Buffer.byteLength(raw, 'utf-8') > MAX_JSON_BODY_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

function normalizeApiPath(rawUrl: string): {pathname: string; searchParams: URLSearchParams} {
  const url = new URL(rawUrl, 'http://localhost');
  let pathname = url.pathname;
  if (pathname.startsWith('/.netlify/functions/api')) {
    pathname = '/api' + pathname.slice('/.netlify/functions/api'.length);
  }
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  return {pathname, searchParams: url.searchParams};
}

export async function handleApiRequest(req: Request): Promise<Response> {
  const method = req.method.toUpperCase();
  const {pathname, searchParams} = normalizeApiPath(req.url);

  try {
    // GET /api/news
    if (method === 'GET' && pathname === '/api/news') {
      let store = await loadStore();
      const lastSyncTime = store.syncMeta.lastSyncedAt
        ? new Date(store.syncMeta.lastSyncedAt).getTime()
        : 0;
      const isStale = !lastSyncTime || Date.now() - lastSyncTime > STALE_SYNC_MS;

      const wantsFresh = searchParams.get('fresh') === '1';
      const needsNepalJudicialUpgrade = store.articles.some(
        (a) => a.section === 'nepal' && !a.isManual && typeof a.judicialScore !== 'number',
      );

      if (
        store.articles.length === 0 ||
        isStale ||
        needsNepalJudicialUpgrade ||
        (wantsFresh && Date.now() - lastSyncTime > 4_000)
      ) {
        await runRssSync(3000);
        store = await loadStore();
      }

      const section = searchParams.get('section') || 'all';
      const category = searchParams.get('category') || 'all';
      const query = (searchParams.get('q') || '').trim().toLowerCase();

      let filtered = store.articles.filter((a) => {
        if (a.section === 'nepal' && !a.isManual) {
          return evaluateNepalJudicialRelevance(`${a.title} ${a.summary}`).keep;
        }
        return true;
      });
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

      return jsonResponse({
        articles: filtered,
        topFifteen,
        breaking,
        syncMeta: store.syncMeta,
        feeds: store.feeds,
      });
    }

    // GET /api/quiz
    if (method === 'GET' && pathname === '/api/quiz') {
      try {
        const store = await loadStore();
        const questions = generateQuizFromArticles(store.articles);
        return jsonResponse({questions});
      } catch {
        return jsonResponse({questions: []});
      }
    }

    // POST /api/sync
    if (method === 'POST' && pathname === '/api/sync') {
      const now = Date.now();
      if (now - lastManualSyncAt < 3_000) {
        const store = await loadStore();
        return jsonResponse({
          added: 0,
          total: store.articles.length,
          syncMeta: store.syncMeta,
          feeds: store.feeds,
          throttled: true,
        });
      }
      lastManualSyncAt = now;
      const summary = await runRssSync(3200);
      const store = await loadStore();
      return jsonResponse({
        ...summary,
        total: store.articles.length,
        syncMeta: store.syncMeta,
        feeds: store.feeds,
      });
    }

    // GET /api/auth/status
    if (method === 'GET' && pathname === '/api/auth/status') {
      const status = await isAdminConfigured();
      return jsonResponse(status);
    }

    // POST /api/auth/setup
    if (method === 'POST' && pathname === '/api/auth/setup') {
      const body = await parseJsonBody(req);
      const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
      if (passcode.length < 6) {
        return jsonResponse({error: 'Passcode must be at least 6 characters.'}, 400);
      }
      const ok = await claimFirstAdminPasscode(passcode);
      if (!ok) {
        return jsonResponse({error: 'Admin passcode is already configured.'}, 409);
      }
      const token = await issueSessionToken();
      return jsonResponse({token}, 201);
    }

    // POST /api/auth/login
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await parseJsonBody(req);
      const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
      if (!passcode) {
        return jsonResponse({error: 'Passcode is required.'}, 400);
      }
      const valid = await verifyAdminPasscode(passcode);
      if (!valid) {
        return jsonResponse({error: 'Invalid passcode.'}, 401);
      }
      const token = await issueSessionToken();
      return jsonResponse({token});
    }

    // POST /api/articles/:id/view (Public view tracking for Top 15 of the Hour)
    if (method === 'POST' && pathname.startsWith('/api/articles/') && pathname.endsWith('/view')) {
      const id = decodeURIComponent(
        pathname.slice('/api/articles/'.length, pathname.length - '/view'.length),
      );
      const store = await loadStore();
      const target = store.articles.find((a) => a.id === id);
      if (!target) {
        return jsonResponse({error: 'Article not found.'}, 404);
      }
      target.viewCount = (target.viewCount ?? 0) + 1;
      store.articles = assignDailyTopFifteen(store.articles);
      await saveStore(store);
      const topFifteen = store.articles
        .filter((a) => a.isTopFifteen)
        .sort((a, b) => (a.topFifteenRank ?? 99) - (b.topFifteenRank ?? 99))
        .slice(0, 15);
      return jsonResponse({
        viewCount: target.viewCount,
        topFifteen,
      });
    }

    // --- Protected Studio Routes ---
    // POST /api/articles
    if (method === 'POST' && pathname === '/api/articles') {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const body = await parseJsonBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const articleBody = typeof body.body === 'string' ? body.body.trim() : '';
      const section = body.section;
      const category = body.category;

      if (!title || title.length > 240) {
        return jsonResponse({error: 'A concise headline (1–240 characters) is required.'}, 400);
      }
      if (!isValidSection(section) || !isValidCategory(section, category)) {
        return jsonResponse({error: 'Valid section and category are required.'}, 400);
      }
      if (!summary && !articleBody) {
        return jsonResponse({error: 'Provide a summary or article body.'}, 400);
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
        titleNe:
          typeof body.titleNe === 'string' && body.titleNe.trim() ? body.titleNe.trim() : undefined,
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
      return jsonResponse({article: newArticle}, 201);
    }

    // PUT /api/articles/:id
    if (method === 'PUT' && pathname.startsWith('/api/articles/')) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const id = decodeURIComponent(pathname.slice('/api/articles/'.length));
      const store = await loadStore();
      const idx = store.articles.findIndex((a) => a.id === id);
      if (idx === -1) {
        return jsonResponse({error: 'Article not found.'}, 404);
      }

      const existing = store.articles[idx];
      const body = await parseJsonBody(req);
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
      return jsonResponse({article: updated});
    }

    // DELETE /api/articles/:id
    if (method === 'DELETE' && pathname.startsWith('/api/articles/')) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const id = decodeURIComponent(pathname.slice('/api/articles/'.length));
      const store = await loadStore();
      const prevLen = store.articles.length;
      store.articles = store.articles.filter((a) => a.id !== id);
      if (store.articles.length === prevLen) {
        return jsonResponse({error: 'Article not found.'}, 404);
      }
      await saveStore(store);
      await recalculateTopFifteen();
      return jsonResponse({deleted: true});
    }

    // POST /api/feeds
    if (method === 'POST' && pathname === '/api/feeds') {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const body = await parseJsonBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      const section = body.section;
      const defaultCategory = body.defaultCategory;
      const language: 'en' | 'ne' = body.language === 'ne' ? 'ne' : 'en';

      if (!name || !rawUrl) {
        return jsonResponse({error: 'Feed name and RSS URL are required.'}, 400);
      }
      if (!isValidSection(section) || !isValidCategory(section, defaultCategory)) {
        return jsonResponse({error: 'Valid section and default category are required.'}, 400);
      }

      const urlCheck = await validatePublicHttpUrl(rawUrl);
      if (!urlCheck.ok) {
        return jsonResponse({error: urlCheck.reason}, 400);
      }

      const store = await loadStore();
      const duplicate = store.feeds.some(
        (f) => f.url.toLowerCase() === urlCheck.url.toString().toLowerCase(),
      );
      if (duplicate) {
        return jsonResponse({error: 'This RSS feed URL is already registered.'}, 409);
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
      return jsonResponse({feed: newFeed}, 201);
    }

    // PATCH /api/feeds/:id
    if (method === 'PATCH' && pathname.startsWith('/api/feeds/')) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const id = decodeURIComponent(pathname.slice('/api/feeds/'.length));
      const store = await loadStore();
      const feed = store.feeds.find((f) => f.id === id);
      if (!feed) {
        return jsonResponse({error: 'Feed not found.'}, 404);
      }
      const body = await parseJsonBody(req);
      if (typeof body.enabled === 'boolean') {
        feed.enabled = body.enabled;
      }
      await saveStore(store);
      return jsonResponse({feed});
    }

    // DELETE /api/feeds/:id
    if (method === 'DELETE' && pathname.startsWith('/api/feeds/')) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;

      const id = decodeURIComponent(pathname.slice('/api/feeds/'.length));
      const store = await loadStore();
      const before = store.feeds.length;
      store.feeds = store.feeds.filter((f) => f.id !== id);
      if (store.feeds.length === before) {
        return jsonResponse({error: 'Feed not found.'}, 404);
      }
      await saveStore(store);
      return jsonResponse({deleted: true});
    }

    return jsonResponse({error: 'API route not found.'}, 404);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonResponse({error: 'Request payload too large.'}, 413);
    }
    if (err instanceof SyntaxError) {
      return jsonResponse({error: 'Invalid JSON request body.'}, 400);
    }
    console.error(`Error in ${method} ${pathname}:`, err);
    return jsonResponse({error: 'Internal server error.'}, 500);
  }
}
