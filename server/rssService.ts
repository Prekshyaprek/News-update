import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import Parser from 'rss-parser';
import type {
  InternationalCategory,
  NepalCategory,
  NewsArticle,
  NewsCategory,
  NewsSection,
  RssFeedSource,
} from '../src/types/news.ts';
import {DEFAULT_FEEDS, loadStore, saveStore} from './store.ts';

const BUILTIN_FEED_URLS = new Set(DEFAULT_FEEDS.map((f) => f.url));

type MediaTag = {$?: {url?: string}} | Array<{$?: {url?: string}}>;

type CustomFeedItem = {
  title?: string;
  link?: string;
  guid?: string;
  pubDate?: string;
  isoDate?: string;
  creator?: string;
  author?: string;
  content?: string;
  contentSnippet?: string;
  summary?: string;
  categories?: Array<string | {_?: string}>;
  enclosure?: {url?: string};
  'media:content'?: MediaTag;
  'media:thumbnail'?: MediaTag;
  'content:encoded'?: string;
};

const parser = new Parser<Record<string, unknown>, CustomFeedItem>({
  timeout: 4500,
  headers: {
    'User-Agent': 'PrekNewsUpdaterRSS/1.0 (+personal-news-aggregator)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
  },
  customFields: {
    item: ['media:content', 'media:thumbnail', 'content:encoded'],
  },
});

function isPrivateOrLoopbackIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80:')) return true;
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrLoopbackIp(normalized.slice(7));
  }
  const parts = normalized.split('.').map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export async function validatePublicHttpUrl(rawUrl: string): Promise<{ok: true; url: URL} | {ok: false; reason: string}> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {ok: false, reason: 'Invalid URL format.'};
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {ok: false, reason: 'Only http:// and https:// feed URLs are allowed.'};
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return {ok: false, reason: 'Local or internal hostnames are not permitted.'};
  }

  if (net.isIP(host)) {
    if (isPrivateOrLoopbackIp(host)) {
      return {ok: false, reason: 'Private or loopback IP addresses are not permitted.'};
    }
    return {ok: true, url: parsed};
  }

  try {
    const records = await dns.lookup(host, {all: true});
    if (records.length === 0 || records.some((r) => isPrivateOrLoopbackIp(r.address))) {
      return {ok: false, reason: 'Feed hostname resolves to a restricted address.'};
    }
  } catch {
    return {ok: false, reason: 'Unable to resolve feed hostname.'};
  }

  return {ok: true, url: parsed};
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function htmlToCleanParagraphs(rawHtml: string): string {
  const withBreaks = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote|br)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const decoded = decodeHtmlEntities(withBreaks);
  return decoded
    .split(/\n{2,}/)
    .map((para) => para.replace(/\s+/g, ' ').trim())
    .filter((para) => para.length > 0)
    .join('\n\n');
}

function extractMediaTagUrl(tag?: MediaTag): string | undefined {
  if (!tag) return undefined;
  if (Array.isArray(tag)) {
    for (const entry of tag) {
      if (entry?.$?.url) return entry.$.url;
    }
    return undefined;
  }
  return tag.$?.url;
}

function normalizeNewsImageUrl(raw: string): string | undefined {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    let href = parsed.toString();
    // Upgrade low-res BBC 240px RSS thumbnails to sharp 800px images
    if (parsed.hostname === 'ichef.bbci.co.uk') {
      href = href.replace(/\/ace\/(ws|standard)\/\d+\//i, '/ace/$1/800/');
    }
    return href;
  } catch {
    return undefined;
  }
}

function extractImageUrl(item: CustomFeedItem, rawHtml: string): string | undefined {
  const candidates: Array<string | undefined> = [
    extractMediaTagUrl(item['media:content']),
    extractMediaTagUrl(item['media:thumbnail']),
    item.enclosure?.url,
  ];
  const imgSrcMatch = rawHtml.match(/<img[^>]+(?:data-lazy-src|data-src|src)=["']([^"']+)["']/i);
  if (imgSrcMatch?.[1]) candidates.push(imgSrcMatch[1]);

  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = normalizeNewsImageUrl(candidate);
    if (normalized) return normalized;
  }
  return undefined;
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function classifyNepalCategory(text: string, fallback: NepalCategory): NepalCategory {
  const lower = text.toLowerCase();
  if (/gazette|rajpatra|राजपत्र|ऐन|नियमावली|विधेयक|संशोधन|अध्यादेश|कानून|कानुन|act\b|ordinance|bill\b|statute|regulation|law\b|legal/i.test(lower)) {
    return /parliament|संसद|प्रतिनिधि सभा|राष्ट्रिय सभा|सभामुख|supreme court|सर्वोच्च|न्यायालय|अदालत|न्यायाधीश|इजलास|judiciary|bench|verdict|writ/i.test(lower)
      ? 'Parliament & Judiciary'
      : 'Law & Gazette';
  }
  if (/parliament|संसद|सदन|प्रतिनिधि सभा|राष्ट्रिय सभा|supreme court|सर्वोच्च|अदालत|न्याय|इजलास|judiciary|verdict|constitutional|संवैधानिक|रिट|मुद्दा/i.test(lower)) {
    return 'Parliament & Judiciary';
  }
  if (/cabinet|मन्त्रिपरिषद्|सरकार|मन्त्रालय|मन्त्री|ministry|prime minister|प्रधानमन्त्री|government|policy|निर्वाचन|आयोग|अख्तियार|गृह|परराष्ट्र/i.test(lower)) {
    return 'Government Updates';
  }
  if (/politics|पार्टी|दल|कांग्रेस|एमाले|माओवादी|रास्वपा|चुनाव|election|coalition|गठबन्धन|सांसद|नेता|अध्यक्ष|महाधिवेशन/i.test(lower)) {
    return 'Politics';
  }
  if (/economy|बैंक|राष्ट्र बैंक|nepse|नेप्से|सेयर|बजेट|budget|कर|tax|व्यापार|trade|export|import|remittance|रेमिट्यान्स|रुपैयाँ|उद्योग|जलविद्युत|अर्थ|सुन|चाँदी|लगानी/i.test(lower)) {
    return 'Economy';
  }
  if (/cricket|क्रिकेट|football|फुटबल|साफ|saff|खेल|खेलाडी|कप|match|tournament|gold medal|नेपाल प्रिमियर|npl|sports|olympic|बास्केटबल/i.test(lower)) {
    return 'Sports';
  }
  if (/society|समाज|स्वास्थ्य|शिक्षा|education|health|heritage|संस्कृति|पर्व|यातायात|मौसम|earthquake|प्रहरी|दुर्घटना|अस्पताल/i.test(lower)) {
    return 'Society';
  }
  return fallback;
}

function classifyInternationalCategory(text: string, fallback: InternationalCategory): InternationalCategory {
  const lower = text.toLowerCase();
  if (/icj|icc|international court|treaty|geneva|un charter|humanitarian law|arbitration|jurisdiction|extradition|sovereignty|international law|tribunal|unsc/i.test(lower)) {
    return 'International Law';
  }
  if (/supreme court|court of appeal|ruling|judgment|lawsuit|legal practice|bar association|litigation|verdict|indictment|statute|constitutional court/i.test(lower)) {
    return 'Practice & Courts';
  }
  if (/nato|pentagon|sanctions|superpower|nuclear|indo-pacific|south china sea|security council|diplomacy|summit|g7|brics|alliance|geopolitic|bilateral|ceasefire|treaty|embassy|tariff|border|taiwan|ukraine|gaza|middle east|russia|china|washington|beijing/i.test(lower)) {
    return /superpower|brics|g7|nato|pentagon|nuclear|sanctions|washington|beijing|russia|china/i.test(lower)
      ? 'World Power'
      : 'World & Geopolitics';
  }
  if (/\bai\b|artificial intelligence|quantum|cyber|software|semiconductor|chip|space|nasa|linux|robotics|algorithm|open source|tech/i.test(lower)) {
    return 'Tech';
  }
  if (/market|central bank|fed\b|imf|world bank|tariff|gdp|inflation|stock|earnings|trade deal|economy|business|merger/i.test(lower)) {
    return 'Business';
  }
  if (/discovery|archaeology|museum|curious|unusual|viral|science|culture|record|oddity/i.test(lower)) {
    return 'Interesting News';
  }
  return fallback;
}

function classifyArticleCategory(section: NewsSection, text: string, fallback: NewsCategory): NewsCategory {
  if (section === 'nepal') {
    return classifyNepalCategory(text, fallback as NepalCategory);
  }
  return classifyInternationalCategory(text, fallback as InternationalCategory);
}

function buildAcademicTakeaway(category: NewsCategory, title: string): string {
  switch (category) {
    case 'Law & Gazette':
      return `नेपालको कानुनी तथा राजपत्र व्यवस्थामा प्रभाव: "${title.slice(0, 75)}"`;
    case 'Parliament & Judiciary':
      return 'संसदीय प्रक्रिया, शक्ति पृथकीकरण वा संवैधानिक न्यायशास्त्रसम्बन्धी मुख्य पक्ष विश्लेषण गर्नुहोस्।';
    case 'International Law':
      return 'Review treaty obligations, customary international law norms, and state jurisdiction principles.';
    case 'Practice & Courts':
      return 'Analyze comparative judicial reasoning, precedent, and procedural standards.';
    case 'World Power':
    case 'World & Geopolitics':
      return 'Assess strategic alignment, diplomatic leverage, and regional balance-of-power shifts.';
    case 'Economy':
    case 'Business':
      return 'Connect fiscal/monetary indicators to macroeconomic stability and trade policy.';
    default:
      return 'Track key institutional actors, policy shifts, and constitutional context.';
  }
}

function computeReadTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(12, Math.ceil(words / 180)));
}

function makeStableId(feedId: string, linkOrTitle: string): string {
  return 'rss-' + crypto.createHash('sha1').update(`${feedId}:${linkOrTitle}`).digest('hex').slice(0, 14);
}

async function fetchSingleFeed(
  feed: RssFeedSource,
  perFeedTimeoutMs: number,
): Promise<{articles: NewsArticle[]; error?: string}> {
  let targetUrl = feed.url.trim();
  if (BUILTIN_FEED_URLS.has(feed.url)) {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {articles: [], error: 'Invalid protocol'};
      }
      targetUrl = parsed.toString();
    } catch {
      return {articles: [], error: 'Invalid feed URL'};
    }
  } else {
    const urlCheck = await validatePublicHttpUrl(feed.url);
    if (!urlCheck.ok) {
      return {articles: [], error: urlCheck.reason};
    }
    targetUrl = urlCheck.url.toString();
  }

  try {
    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(perFeedTimeoutMs),
      headers: {
        'User-Agent': 'PrekNewsUpdaterRSS/1.0 (+personal-news-aggregator)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      },
    });

    if (!response.ok) {
      return {articles: [], error: `HTTP ${response.status}`};
    }

    const xml = await response.text();
    const parsed = await parser.parseString(xml);
    const items = (parsed.items || []).slice(0, 15);

    const mapped: NewsArticle[] = [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
      const item = items[itemIndex];
      const title = decodeHtmlEntities((item.title || '').replace(/\s+/g, ' ').trim());
      if (!title) continue;

      if (feed.section === 'nepal' && feed.language === 'ne' && !hasDevanagari(title)) {
        continue;
      }

      const rawHtml = item['content:encoded'] || item.content || item.summary || item.contentSnippet || '';
      const cleanBody = htmlToCleanParagraphs(rawHtml);
      const snippetClean = decodeHtmlEntities(item.contentSnippet || '').replace(/\s+/g, ' ').trim();
      const summarySource =
        (cleanBody && cleanBody.length > snippetClean.length ? cleanBody : snippetClean) ||
        cleanBody ||
        title;
      const summary =
        summarySource.length > 300 ? `${summarySource.slice(0, 297).trim()}...` : summarySource;

      const link = item.link && /^https?:\/\//i.test(item.link) ? item.link.trim() : undefined;
      const categoryList = (item.categories || [])
        .map((c) => (typeof c === 'string' ? c : c?._ || ''))
        .join(' ');
      const classificationText = `${title} ${summary} ${categoryList}`;
      const category = classifyArticleCategory(feed.section, classificationText, feed.defaultCategory);

      const pubDateRaw = item.isoDate || item.pubDate;
      const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
      const publishedAt = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();

      const language = hasDevanagari(title) ? 'ne' : feed.language;

      // Prominence score based on position in the source feed + major portal reach
      const feedPositionScore = Math.max(0, 15 - itemIndex) * 4;
      const highReachIds = new Set([
        'feed-onlinekhabar-np',
        'feed-setopati-np',
        'feed-ratopati-np',
        'feed-bbc-nepali',
        'feed-gorkhapatra-np',
        'feed-bbc-world',
        'feed-aljazeera',
        'feed-nyt-world',
        'feed-guardian-world',
        'feed-thediplomat',
        'feed-foreignpolicy',
      ]);
      const outletWeight = highReachIds.has(feed.id) ? 20 : 8;
      const popularityScore = feedPositionScore + outletWeight;

      mapped.push({
        id: makeStableId(feed.id, link || title),
        title,
        summary,
        body: cleanBody || summary,
        section: feed.section,
        category,
        sourceName: feed.name,
        sourceUrl: link,
        author: item.creator || item.author || undefined,
        language,
        publishedAt,
        readTimeMinutes: computeReadTime(cleanBody || summary),
        isManual: false,
        isTopFifteen: false,
        isBreaking: false,
        academicTakeaway: buildAcademicTakeaway(category, title),
        imageUrl: extractImageUrl(item, rawHtml),
        viewCount: 0,
        popularityScore,
      });
    }

    return {articles: mapped};
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Feed fetch failed';
    return {articles: [], error: message};
  }
}

function pickDiversePool(
  candidates: NewsArticle[],
  limit: number,
  alreadyUsedIds: Set<string>,
): NewsArticle[] {
  const picked: NewsArticle[] = [];
  const sourceCounts = new Map<string, number>();

  for (const item of candidates) {
    if (picked.length >= limit) break;
    if (alreadyUsedIds.has(item.id)) continue;
    const count = sourceCounts.get(item.sourceName) ?? 0;
    if (count >= 2) continue;
    alreadyUsedIds.add(item.id);
    sourceCounts.set(item.sourceName, count + 1);
    picked.push(item);
  }

  if (picked.length < limit) {
    for (const item of candidates) {
      if (picked.length >= limit) break;
      if (alreadyUsedIds.has(item.id)) continue;
      alreadyUsedIds.add(item.id);
      picked.push(item);
    }
  }

  return picked;
}

function computeMostViewedScore(article: NewsArticle): number {
  const views = article.viewCount ?? 0;
  const popularity = article.popularityScore ?? 10;
  const pubTime = new Date(article.publishedAt).getTime();
  const ageHours = Math.max(0, (Date.now() - (Number.isNaN(pubTime) ? Date.now() : pubTime)) / 3_600_000);
  // Real reader views always dominate; for unclicked items, top feed prominence + hourly freshness rank highest
  const freshnessScore = Math.max(0, 48 - ageHours * 2);
  return views * 1000 + popularity + freshnessScore;
}

export function assignDailyTopFifteen(articles: NewsArticle[]): NewsArticle[] {
  const cleared = articles.map((a) => ({
    ...a,
    topFifteenRank: a.isManual && a.isTopFifteen ? a.topFifteenRank : undefined,
    isTopFifteen: a.isManual ? a.isTopFifteen : false,
  }));

  const usedIds = new Set<string>();

  // 1) Top 10 Nepali dispatches of the hour (most viewed & highest hourly prominence)
  const pinnedNepal = cleared.filter((a) => a.isManual && a.isTopFifteen && a.section === 'nepal');
  pinnedNepal.forEach((a) => usedIds.add(a.id));

  const nepalCandidates = cleared
    .filter((a) => a.section === 'nepal' && !usedIds.has(a.id))
    .sort((a, b) => computeMostViewedScore(b) - computeMostViewedScore(a));

  const top10Nepal = [
    ...pinnedNepal.slice(0, 10),
    ...pickDiversePool(nepalCandidates, Math.max(0, 10 - pinnedNepal.length), usedIds),
  ].slice(0, 10);

  // 2) Top 5 International dispatches of the hour (most viewed geopolitics & world news)
  const pinnedIntl = cleared.filter(
    (a) => a.isManual && a.isTopFifteen && a.section === 'international',
  );
  pinnedIntl.forEach((a) => usedIds.add(a.id));

  const geopoliticalCats: NewsCategory[] = [
    'World & Geopolitics',
    'World Power',
    'International Law',
    'Practice & Courts',
  ];

  const intlStrictGeo = cleared
    .filter(
      (a) =>
        a.section === 'international' &&
        !usedIds.has(a.id) &&
        geopoliticalCats.includes(a.category),
    )
    .sort((a, b) => computeMostViewedScore(b) - computeMostViewedScore(a));

  const intlFallback = cleared
    .filter((a) => a.section === 'international' && !usedIds.has(a.id))
    .sort((a, b) => computeMostViewedScore(b) - computeMostViewedScore(a));

  const neededIntl = Math.max(0, 5 - pinnedIntl.length);
  const pickedGeo = pickDiversePool(intlStrictGeo, neededIntl, usedIds);
  const pickedFallback =
    pickedGeo.length < neededIntl
      ? pickDiversePool(intlFallback, neededIntl - pickedGeo.length, usedIds)
      : [];

  const top5Intl = [...pinnedIntl.slice(0, 5), ...pickedGeo, ...pickedFallback].slice(0, 5);

  const combinedTop15 = [...top10Nepal, ...top5Intl];
  const rankById = new Map<string, number>();
  combinedTop15.forEach((item, idx) => {
    rankById.set(item.id, idx + 1);
  });

  return cleared.map((a) => {
    const rank = rankById.get(a.id);
    if (rank !== undefined) {
      return {...a, isTopFifteen: true, topFifteenRank: rank};
    }
    return a;
  });
}

let activeSyncPromise: Promise<{added: number; total: number}> | null = null;

export async function runRssSync(perFeedTimeoutMs = 3000): Promise<{added: number; total: number}> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    const store = await loadStore();
    let addedCount = 0;

    try {
      const enabledFeeds = store.feeds.filter((f) => f.enabled);
      const results = await Promise.all(
        enabledFeeds.map(async (feed) => ({
          feed,
          result: await fetchSingleFeed(feed, perFeedTimeoutMs),
        })),
      );

      const nowIso = new Date().toISOString();
      const manualArticles = store.articles.filter((a) => a.isManual);
      const existingRssById = new Map<string, NewsArticle>();
      for (const art of store.articles) {
        if (!art.isManual) existingRssById.set(art.id, art);
      }

      const freshRssMap = new Map<string, NewsArticle>(existingRssById);

      for (const {feed, result} of results) {
        const feedTarget = store.feeds.find((f) => f.id === feed.id);
        if (feedTarget) {
          feedTarget.lastFetchedAt = nowIso;
          if (result.error) {
            feedTarget.lastStatus = 'error';
            feedTarget.lastError = result.error;
            feedTarget.lastCount = 0;
          } else {
            feedTarget.lastStatus = 'ok';
            feedTarget.lastError = undefined;
            feedTarget.lastCount = result.articles.length;
          }
        }

        for (const item of result.articles) {
          const prev = existingRssById.get(item.id);
          if (!prev) {
            addedCount += 1;
          }
          freshRssMap.set(item.id, {
            ...item,
            viewCount: prev?.viewCount ?? item.viewCount ?? 0,
            imageUrl: item.imageUrl || prev?.imageUrl,
          });
        }
      }

      const allRss = Array.from(freshRssMap.values()).sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );
      const nepalRss = allRss.filter((a) => a.section === 'nepal').slice(0, 220);
      const intlRss = allRss.filter((a) => a.section === 'international').slice(0, 220);

      // Enrich top lead Nepali and International articles with real news og:image if RSS omitted thumbnail
      const builtinHosts = new Set(
        DEFAULT_FEEDS.map((f) => {
          try {
            return new URL(f.url).hostname.replace(/^www\./, '');
          } catch {
            return '';
          }
        }).filter(Boolean),
      );
      const toEnrich = [
        ...nepalRss.filter((a) => !a.imageUrl && a.sourceUrl).slice(0, 6),
        ...intlRss.filter((a) => !a.imageUrl && a.sourceUrl).slice(0, 3),
      ];
      if (toEnrich.length > 0) {
        await Promise.allSettled(
          toEnrich.map(async (art) => {
            if (!art.sourceUrl) return;
            try {
              const host = new URL(art.sourceUrl).hostname.replace(/^www\./, '');
              if (!builtinHosts.has(host)) {
                const check = await validatePublicHttpUrl(art.sourceUrl);
                if (!check.ok) return;
              }
              const pageRes = await fetch(art.sourceUrl, {
                signal: AbortSignal.timeout(1600),
                headers: {
                  'User-Agent': 'Mozilla/5.0 (compatible; NewsUpdatesBot/1.0)',
                  Accept: 'text/html',
                },
              });
              if (!pageRes.ok) return;
              const htmlChunk = (await pageRes.text()).slice(0, 32000);
              const ogMatch =
                htmlChunk.match(
                  /<meta[^>]+(?:property=["']og:image["']|name=["']twitter:image["'])[^>]+content=["']([^"']+)["']/i,
                ) ||
                htmlChunk.match(
                  /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property=["']og:image["']|name=["']twitter:image["'])/i,
                );
              if (ogMatch?.[1]) {
                const img = normalizeNewsImageUrl(decodeHtmlEntities(ogMatch[1]));
                if (img) art.imageUrl = img;
              }
            } catch {
              // ignore slow page metadata fetch
            }
          }),
        );
      }

      const combined = [...manualArticles, ...nepalRss, ...intlRss].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );

      const ranked = assignDailyTopFifteen(combined);
      store.articles = ranked;
      store.syncMeta.lastSyncedAt = nowIso;
      store.syncMeta.nextSyncAt = new Date(
        Date.now() + store.syncMeta.syncIntervalMinutes * 60 * 1000,
      ).toISOString();
      store.syncMeta.isSyncing = false;
      await saveStore(store);

      return {added: addedCount, total: store.articles.length};
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

export async function recalculateTopFifteen(): Promise<void> {
  const store = await loadStore();
  store.articles = assignDailyTopFifteen(store.articles);
  await saveStore(store);
}
