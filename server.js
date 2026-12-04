// server.ts
import express2 from "express";
import fs2 from "fs";
import http from "http";
import path2 from "path";
import { createServer as createViteServer } from "vite";

// server/app.ts
import express from "express";

// server/apiHandler.ts
import crypto3 from "crypto";

// src/types/news.ts
var NEPAL_CATEGORIES = [
  "Politics",
  "Government Updates",
  "Law & Gazette",
  "Parliament & Judiciary",
  "Economy",
  "Society",
  "Sports"
];
var INTERNATIONAL_CATEGORIES = [
  "World & Geopolitics",
  "International Law",
  "Practice & Courts",
  "World Power",
  "Tech",
  "Business",
  "Interesting News"
];

// server/auth.ts
import crypto from "crypto";

// server/store.ts
import fs from "fs";
import path from "path";
import { getStore } from "@netlify/blobs";
var DATA_DIR = path.resolve(process.cwd(), "data");
var STORE_PATH = path.join(DATA_DIR, "store.json");
var NETLIFY_STORE_NAME = "prek-news-store";
var NETLIFY_BLOB_KEY = "dispatch-state";
var DEFAULT_FEEDS = [
  // --- Nepali National News Channels (Devanagari Headings) ---
  {
    id: "feed-onlinekhabar-np",
    name: "\u0905\u0928\u0932\u093E\u0907\u0928\u0916\u092C\u0930 (OnlineKhabar)",
    url: "https://www.onlinekhabar.com/feed",
    section: "nepal",
    defaultCategory: "Politics",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-setopati-np",
    name: "\u0938\u0947\u0924\u094B\u092A\u093E\u091F\u0940 (Setopati)",
    url: "https://www.setopati.com/feed",
    section: "nepal",
    defaultCategory: "Government Updates",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-ratopati-np",
    name: "\u0930\u093E\u0924\u094B\u092A\u093E\u091F\u0940 (Ratopati)",
    url: "https://www.ratopati.com/feed",
    section: "nepal",
    defaultCategory: "Politics",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-gorkhapatra-np",
    name: "\u0917\u094B\u0930\u0916\u093E\u092A\u0924\u094D\u0930 (Gorkhapatra)",
    url: "https://gorkhapatraonline.com/rss",
    section: "nepal",
    defaultCategory: "Government Updates",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-annapurna-np",
    name: "\u0905\u0928\u094D\u0928\u092A\u0942\u0930\u094D\u0923 \u092A\u094B\u0938\u094D\u091F (Annapurna)",
    url: "https://annapurnapost.com/rss",
    section: "nepal",
    defaultCategory: "Politics",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-khabarhub-np",
    name: "\u0916\u092C\u0930\u0939\u092C (Khabarhub)",
    url: "https://www.khabarhub.com/feed",
    section: "nepal",
    defaultCategory: "Society",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-nepalkhabar-np",
    name: "\u0928\u0947\u092A\u093E\u0932\u0916\u092C\u0930 (Nepalkhabar)",
    url: "https://nepalkhabar.com/feed",
    section: "nepal",
    defaultCategory: "Economy",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-baahrakhari-np",
    name: "\u092C\u093E\u0939\u094D\u0930\u0916\u0930\u0940 (Baahrakhari)",
    url: "https://baahrakhari.com/feed",
    section: "nepal",
    defaultCategory: "Law & Gazette",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-shilapatra-np",
    name: "\u0936\u093F\u0932\u093E\u092A\u0924\u094D\u0930 (Shilapatra)",
    url: "https://shilapatra.com/feed",
    section: "nepal",
    defaultCategory: "Parliament & Judiciary",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-imagekhabar-np",
    name: "\u0907\u092E\u0947\u091C\u0916\u092C\u0930 (Imagekhabar)",
    url: "https://www.imagekhabar.com/feed/",
    section: "nepal",
    defaultCategory: "Society",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-bbc-nepali",
    name: "\u092C\u0940\u092C\u0940\u0938\u0940 \u0928\u0947\u092A\u093E\u0932\u0940 (BBC Nepali)",
    url: "https://feeds.bbci.co.uk/nepali/rss.xml",
    section: "nepal",
    defaultCategory: "Politics",
    language: "ne",
    enabled: true,
    lastStatus: "pending"
  },
  // --- Diverse International, Geopolitics & Law News Channels (English) ---
  {
    id: "feed-bbc-world",
    name: "BBC World News",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-aljazeera",
    name: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    section: "international",
    defaultCategory: "World Power",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-guardian-world",
    name: "The Guardian World",
    url: "https://www.theguardian.com/world/rss",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-dw-world",
    name: "DW World",
    url: "https://rss.dw.com/rdf/rss-en-world",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-france24",
    name: "France 24",
    url: "https://www.france24.com/en/rss",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-nyt-world",
    name: "New York Times World",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
    section: "international",
    defaultCategory: "World Power",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-npr-world",
    name: "NPR World",
    url: "https://feeds.npr.org/1004/rss.xml",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-pbs-world",
    name: "PBS NewsHour World",
    url: "https://www.pbs.org/newshour/feeds/rss/world",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-thediplomat",
    name: "The Diplomat",
    url: "https://thediplomat.com/feed/",
    section: "international",
    defaultCategory: "World Power",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-foreignpolicy",
    name: "Foreign Policy",
    url: "https://foreignpolicy.com/feed/",
    section: "international",
    defaultCategory: "World Power",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-scmp-world",
    name: "South China Morning Post",
    url: "https://www.scmp.com/rss/91/feed",
    section: "international",
    defaultCategory: "World & Geopolitics",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-ejiltalk",
    name: "EJIL: Talk! (Intl Law)",
    url: "https://www.ejiltalk.org/feed/",
    section: "international",
    defaultCategory: "International Law",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-opiniojuris",
    name: "Opinio Juris",
    url: "https://opiniojuris.org/feed/",
    section: "international",
    defaultCategory: "Practice & Courts",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-un-law",
    name: "UN News \u2014 Law & Justice",
    url: "https://news.un.org/feed/subscribe/en/news/topic/law-and-crime-prevention/feed/rss.xml",
    section: "international",
    defaultCategory: "Practice & Courts",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  },
  {
    id: "feed-arstechnica",
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/index",
    section: "international",
    defaultCategory: "Tech",
    language: "en",
    enabled: true,
    lastStatus: "pending"
  }
];
function createDefaultStore() {
  return {
    articles: [],
    feeds: DEFAULT_FEEDS.map((f) => ({ ...f })),
    syncMeta: {
      lastSyncedAt: null,
      nextSyncAt: null,
      syncIntervalMinutes: 60,
      isSyncing: false,
      totalArticles: 0
    },
    adminCredential: null
  };
}
function normalizeParsedStore(parsed) {
  const defaults = createDefaultStore();
  if (!parsed || typeof parsed !== "object") return defaults;
  return {
    articles: Array.isArray(parsed.articles) ? parsed.articles : [],
    feeds: Array.isArray(parsed.feeds) && parsed.feeds.length > 0 ? parsed.feeds : defaults.feeds,
    syncMeta: {
      ...defaults.syncMeta,
      ...parsed.syncMeta || {},
      isSyncing: false
    },
    adminCredential: parsed.adminCredential ?? null,
    sessionSecret: typeof parsed.sessionSecret === "string" ? parsed.sessionSecret : void 0
  };
}
function hasNetlifyBlobsContext() {
  const netlifyGlobal = globalThis.Netlify;
  return Boolean(
    globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT || netlifyGlobal?.env?.get?.("NETLIFY_BLOBS_CONTEXT")
  );
}
function isServerlessEnv() {
  return Boolean(
    hasNetlifyBlobsContext() || globalThis.Netlify || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_EXECUTION_ENV
  );
}
var memoryCachedStore = null;
async function loadStore() {
  if (hasNetlifyBlobsContext()) {
    try {
      const blobStore = getStore(NETLIFY_STORE_NAME);
      const parsed = await blobStore.get(NETLIFY_BLOB_KEY, {
        type: "json"
      });
      if (parsed) {
        const normalized = normalizeParsedStore(parsed);
        memoryCachedStore = normalized;
        return normalized;
      }
      if (memoryCachedStore) return memoryCachedStore;
      memoryCachedStore = createDefaultStore();
      return memoryCachedStore;
    } catch (err) {
      console.error("Netlify Blobs read error, using memory/default store:", err);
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
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      memoryCachedStore = createDefaultStore();
      await saveStore(memoryCachedStore);
      return memoryCachedStore;
    }
    const raw = fs.readFileSync(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    memoryCachedStore = normalizeParsedStore(parsed);
    return memoryCachedStore;
  } catch (err) {
    console.error("Local store read error, using memory fallback:", err);
    memoryCachedStore = createDefaultStore();
    return memoryCachedStore;
  }
}
async function saveStore(store) {
  store.syncMeta.totalArticles = store.articles.length;
  memoryCachedStore = store;
  if (hasNetlifyBlobsContext()) {
    try {
      const blobStore = getStore(NETLIFY_STORE_NAME);
      await blobStore.setJSON(NETLIFY_BLOB_KEY, store);
    } catch (err) {
      console.error("Netlify Blobs write error (kept in memory):", err);
    }
    return;
  }
  if (isServerlessEnv()) {
    return;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf-8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error("Local store write error (kept in memory):", err);
  }
}

// server/auth.ts
var EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
async function getSessionSecret() {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  try {
    const store = await loadStore();
    if (store.sessionSecret && store.sessionSecret.length >= 32) {
      return store.sessionSecret;
    }
    const generated = crypto.randomBytes(32).toString("hex");
    store.sessionSecret = generated;
    await saveStore(store);
    return generated;
  } catch {
    return EPHEMERAL_SESSION_SECRET;
  }
}
function getEnvAdminPasscode() {
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
}
async function isAdminConfigured() {
  if (getEnvAdminPasscode()) {
    return { configured: true, envManaged: true };
  }
  const store = await loadStore();
  return { configured: Boolean(store.adminCredential), envManaged: false };
}
function hashPasscode(passcode, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return { salt, hash: derived };
}
function verifyPasscodeAgainstHash(passcode, salt, expectedHashHex) {
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
async function verifyAdminPasscode(candidate) {
  const envPass = getEnvAdminPasscode();
  if (envPass) {
    const a = Buffer.from(candidate, "utf-8");
    const b = Buffer.from(envPass, "utf-8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const store = await loadStore();
  if (!store.adminCredential) return false;
  return verifyPasscodeAgainstHash(
    candidate,
    store.adminCredential.salt,
    store.adminCredential.hash
  );
}
async function claimFirstAdminPasscode(passcode) {
  if (getEnvAdminPasscode()) return false;
  const store = await loadStore();
  if (store.adminCredential) return false;
  const { salt, hash } = hashPasscode(passcode);
  store.adminCredential = {
    salt,
    hash,
    claimedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await saveStore(store);
  return true;
}
async function issueSessionToken() {
  const secret = await getSessionSecret();
  const payload = {
    role: "admin",
    exp: Date.now() + 24 * 60 * 60 * 1e3
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
async function verifySessionToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const secret = await getSessionSecret();
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf-8");
  const expectedBuf = Buffer.from(expectedSig, "utf-8");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    return parsed.role === "admin" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}
async function verifyBearerAuth(req) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return globalThis.Response.json(
      { error: "Admin sign-in required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
  const token = authHeader.slice("Bearer ".length).trim();
  try {
    const valid = await verifySessionToken(token);
    if (!valid) {
      return globalThis.Response.json(
        { error: "Session expired or invalid. Please sign in again." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    return null;
  } catch {
    return globalThis.Response.json(
      { error: "Session verification failed." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
}

// server/rssService.ts
import crypto2 from "crypto";
import dns from "dns/promises";
import net from "net";
import Parser from "rss-parser";
var BUILTIN_FEED_URLS = new Set(DEFAULT_FEEDS.map((f) => f.url));
var parser = new Parser({
  timeout: 4500,
  headers: {
    "User-Agent": "PrekNewsUpdaterRSS/1.0 (+personal-news-aggregator)",
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9"
  },
  customFields: {
    item: ["media:content", "media:thumbnail", "content:encoded"]
  }
});
function isPrivateOrLoopbackIp(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "0:0:0:0:0:0:0:1") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80:")) return true;
  if (normalized.startsWith("::ffff:")) {
    return isPrivateOrLoopbackIp(normalized.slice(7));
  }
  const parts = normalized.split(".").map(Number);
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
async function validatePublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "Invalid URL format." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "Only http:// and https:// feed URLs are allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return { ok: false, reason: "Local or internal hostnames are not permitted." };
  }
  if (net.isIP(host)) {
    if (isPrivateOrLoopbackIp(host)) {
      return { ok: false, reason: "Private or loopback IP addresses are not permitted." };
    }
    return { ok: true, url: parsed };
  }
  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0 || records.some((r) => isPrivateOrLoopbackIp(r.address))) {
      return { ok: false, reason: "Feed hostname resolves to a restricted address." };
    }
  } catch {
    return { ok: false, reason: "Unable to resolve feed hostname." };
  }
  return { ok: true, url: parsed };
}
function decodeHtmlEntities(text) {
  return text.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num))).replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}
function htmlToCleanParagraphs(rawHtml) {
  const withBreaks = rawHtml.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<\/(p|div|h1|h2|h3|h4|li|blockquote|br)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ");
  const decoded = decodeHtmlEntities(withBreaks);
  return decoded.split(/\n{2,}/).map((para) => para.replace(/\s+/g, " ").trim()).filter((para) => para.length > 0).join("\n\n");
}
function extractImageUrl(item, rawHtml) {
  const candidates = [
    item.enclosure?.url,
    item["media:content"]?.$?.url,
    item["media:thumbnail"]?.$?.url
  ];
  const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch?.[1]) candidates.push(imgMatch[1]);
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
    }
  }
  return void 0;
}
function hasDevanagari(text) {
  return /[\u0900-\u097F]/.test(text);
}
function classifyNepalCategory(text, fallback) {
  const lower = text.toLowerCase();
  if (/gazette|rajpatra|राजपत्र|ऐन|नियमावली|विधेयक|संशोधन|अध्यादेश|कानून|कानुन|act\b|ordinance|bill\b|statute|regulation|law\b|legal/i.test(lower)) {
    return /parliament|संसद|प्रतिनिधि सभा|राष्ट्रिय सभा|सभामुख|supreme court|सर्वोच्च|न्यायालय|अदालत|न्यायाधीश|इजलास|judiciary|bench|verdict|writ/i.test(lower) ? "Parliament & Judiciary" : "Law & Gazette";
  }
  if (/parliament|संसद|सदन|प्रतिनिधि सभा|राष्ट्रिय सभा|supreme court|सर्वोच्च|अदालत|न्याय|इजलास|judiciary|verdict|constitutional|संवैधानिक|रिट|मुद्दा/i.test(lower)) {
    return "Parliament & Judiciary";
  }
  if (/cabinet|मन्त्रिपरिषद्|सरकार|मन्त्रालय|मन्त्री|ministry|prime minister|प्रधानमन्त्री|government|policy|निर्वाचन|आयोग|अख्तियार|गृह|परराष्ट्र/i.test(lower)) {
    return "Government Updates";
  }
  if (/politics|पार्टी|दल|कांग्रेस|एमाले|माओवादी|रास्वपा|चुनाव|election|coalition|गठबन्धन|सांसद|नेता|अध्यक्ष|महाधिवेशन/i.test(lower)) {
    return "Politics";
  }
  if (/economy|बैंक|राष्ट्र बैंक|nepse|नेप्से|सेयर|बजेट|budget|कर|tax|व्यापार|trade|export|import|remittance|रेमिट्यान्स|रुपैयाँ|उद्योग|जलविद्युत|अर्थ|सुन|चाँदी|लगानी/i.test(lower)) {
    return "Economy";
  }
  if (/cricket|क्रिकेट|football|फुटबल|साफ|saff|खेल|खेलाडी|कप|match|tournament|gold medal|नेपाल प्रिमियर|npl|sports|olympic|बास्केटबल/i.test(lower)) {
    return "Sports";
  }
  if (/society|समाज|स्वास्थ्य|शिक्षा|education|health|heritage|संस्कृति|पर्व|यातायात|मौसम|earthquake|प्रहरी|दुर्घटना|अस्पताल/i.test(lower)) {
    return "Society";
  }
  return fallback;
}
function classifyInternationalCategory(text, fallback) {
  const lower = text.toLowerCase();
  if (/icj|icc|international court|treaty|geneva|un charter|humanitarian law|arbitration|jurisdiction|extradition|sovereignty|international law|tribunal|unsc/i.test(lower)) {
    return "International Law";
  }
  if (/supreme court|court of appeal|ruling|judgment|lawsuit|legal practice|bar association|litigation|verdict|indictment|statute|constitutional court/i.test(lower)) {
    return "Practice & Courts";
  }
  if (/nato|pentagon|sanctions|superpower|nuclear|indo-pacific|south china sea|security council|diplomacy|summit|g7|brics|alliance|geopolitic|bilateral|ceasefire|treaty|embassy|tariff|border|taiwan|ukraine|gaza|middle east|russia|china|washington|beijing/i.test(lower)) {
    return /superpower|brics|g7|nato|pentagon|nuclear|sanctions|washington|beijing|russia|china/i.test(lower) ? "World Power" : "World & Geopolitics";
  }
  if (/\bai\b|artificial intelligence|quantum|cyber|software|semiconductor|chip|space|nasa|linux|robotics|algorithm|open source|tech/i.test(lower)) {
    return "Tech";
  }
  if (/market|central bank|fed\b|imf|world bank|tariff|gdp|inflation|stock|earnings|trade deal|economy|business|merger/i.test(lower)) {
    return "Business";
  }
  if (/discovery|archaeology|museum|curious|unusual|viral|science|culture|record|oddity/i.test(lower)) {
    return "Interesting News";
  }
  return fallback;
}
function classifyArticleCategory(section, text, fallback) {
  if (section === "nepal") {
    return classifyNepalCategory(text, fallback);
  }
  return classifyInternationalCategory(text, fallback);
}
function buildAcademicTakeaway(category, title) {
  switch (category) {
    case "Law & Gazette":
      return `\u0928\u0947\u092A\u093E\u0932\u0915\u094B \u0915\u093E\u0928\u0941\u0928\u0940 \u0924\u0925\u093E \u0930\u093E\u091C\u092A\u0924\u094D\u0930 \u0935\u094D\u092F\u0935\u0938\u094D\u0925\u093E\u092E\u093E \u092A\u094D\u0930\u092D\u093E\u0935: "${title.slice(0, 75)}"`;
    case "Parliament & Judiciary":
      return "\u0938\u0902\u0938\u0926\u0940\u092F \u092A\u094D\u0930\u0915\u094D\u0930\u093F\u092F\u093E, \u0936\u0915\u094D\u0924\u093F \u092A\u0943\u0925\u0915\u0940\u0915\u0930\u0923 \u0935\u093E \u0938\u0902\u0935\u0948\u0927\u093E\u0928\u093F\u0915 \u0928\u094D\u092F\u093E\u092F\u0936\u093E\u0938\u094D\u0924\u094D\u0930\u0938\u092E\u094D\u092C\u0928\u094D\u0927\u0940 \u092E\u0941\u0916\u094D\u092F \u092A\u0915\u094D\u0937 \u0935\u093F\u0936\u094D\u0932\u0947\u0937\u0923 \u0917\u0930\u094D\u0928\u0941\u0939\u094B\u0938\u094D\u0964";
    case "International Law":
      return "Review treaty obligations, customary international law norms, and state jurisdiction principles.";
    case "Practice & Courts":
      return "Analyze comparative judicial reasoning, precedent, and procedural standards.";
    case "World Power":
    case "World & Geopolitics":
      return "Assess strategic alignment, diplomatic leverage, and regional balance-of-power shifts.";
    case "Economy":
    case "Business":
      return "Connect fiscal/monetary indicators to macroeconomic stability and trade policy.";
    default:
      return "Track key institutional actors, policy shifts, and constitutional context.";
  }
}
function computeReadTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(12, Math.ceil(words / 180)));
}
function makeStableId(feedId, linkOrTitle) {
  return "rss-" + crypto2.createHash("sha1").update(`${feedId}:${linkOrTitle}`).digest("hex").slice(0, 14);
}
async function fetchSingleFeed(feed, perFeedTimeoutMs) {
  let targetUrl = feed.url.trim();
  if (BUILTIN_FEED_URLS.has(feed.url)) {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { articles: [], error: "Invalid protocol" };
      }
      targetUrl = parsed.toString();
    } catch {
      return { articles: [], error: "Invalid feed URL" };
    }
  } else {
    const urlCheck = await validatePublicHttpUrl(feed.url);
    if (!urlCheck.ok) {
      return { articles: [], error: urlCheck.reason };
    }
    targetUrl = urlCheck.url.toString();
  }
  try {
    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(perFeedTimeoutMs),
      headers: {
        "User-Agent": "PrekNewsUpdaterRSS/1.0 (+personal-news-aggregator)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9"
      }
    });
    if (!response.ok) {
      return { articles: [], error: `HTTP ${response.status}` };
    }
    const xml = await response.text();
    const parsed = await parser.parseString(xml);
    const items = (parsed.items || []).slice(0, 15);
    const mapped = [];
    for (const item of items) {
      const title = decodeHtmlEntities((item.title || "").replace(/\s+/g, " ").trim());
      if (!title) continue;
      if (feed.section === "nepal" && feed.language === "ne" && !hasDevanagari(title)) {
        continue;
      }
      const rawHtml = item["content:encoded"] || item.content || item.summary || item.contentSnippet || "";
      const cleanBody = htmlToCleanParagraphs(rawHtml);
      const summarySource = cleanBody || decodeHtmlEntities(item.contentSnippet || "").trim() || title;
      const summary = summarySource.length > 260 ? `${summarySource.slice(0, 257).trim()}...` : summarySource;
      const link = item.link && /^https?:\/\//i.test(item.link) ? item.link.trim() : void 0;
      const categoryList = (item.categories || []).map((c) => typeof c === "string" ? c : c?._ || "").join(" ");
      const classificationText = `${title} ${summary} ${categoryList}`;
      const category = classifyArticleCategory(feed.section, classificationText, feed.defaultCategory);
      const pubDateRaw = item.isoDate || item.pubDate;
      const parsedDate = pubDateRaw ? new Date(pubDateRaw) : /* @__PURE__ */ new Date();
      const publishedAt = Number.isNaN(parsedDate.getTime()) ? (/* @__PURE__ */ new Date()).toISOString() : parsedDate.toISOString();
      const language = hasDevanagari(title) ? "ne" : feed.language;
      mapped.push({
        id: makeStableId(feed.id, link || title),
        title,
        summary,
        body: cleanBody || summary,
        section: feed.section,
        category,
        sourceName: feed.name,
        sourceUrl: link,
        author: item.creator || item.author || void 0,
        language,
        publishedAt,
        readTimeMinutes: computeReadTime(cleanBody || summary),
        isManual: false,
        isTopFifteen: false,
        isBreaking: false,
        academicTakeaway: buildAcademicTakeaway(category, title),
        imageUrl: extractImageUrl(item, rawHtml)
      });
    }
    return { articles: mapped };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Feed fetch failed";
    return { articles: [], error: message };
  }
}
function pickDiversePool(candidates, limit, alreadyUsedIds) {
  const picked = [];
  const sourceCounts = /* @__PURE__ */ new Map();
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
function assignDailyTopFifteen(articles) {
  const cleared = articles.map((a) => ({
    ...a,
    topFifteenRank: a.isManual && a.isTopFifteen ? a.topFifteenRank : void 0,
    isTopFifteen: a.isManual ? a.isTopFifteen : false
  }));
  const usedIds = /* @__PURE__ */ new Set();
  const pinnedNepal = cleared.filter((a) => a.isManual && a.isTopFifteen && a.section === "nepal");
  pinnedNepal.forEach((a) => usedIds.add(a.id));
  const nepalPriorityCats = [
    "Law & Gazette",
    "Parliament & Judiciary",
    "Government Updates",
    "Politics",
    "Economy"
  ];
  const nepalCandidates = cleared.filter((a) => a.section === "nepal" && !usedIds.has(a.id)).sort((a, b) => {
    const aTime = new Date(a.publishedAt).getTime();
    const bTime = new Date(b.publishedAt).getTime();
    const aBoost = nepalPriorityCats.includes(a.category) ? 36e5 * 6 : 0;
    const bBoost = nepalPriorityCats.includes(b.category) ? 36e5 * 6 : 0;
    return bTime + bBoost - (aTime + aBoost);
  });
  const top10Nepal = [
    ...pinnedNepal.slice(0, 10),
    ...pickDiversePool(nepalCandidates, Math.max(0, 10 - pinnedNepal.length), usedIds)
  ].slice(0, 10);
  const pinnedIntl = cleared.filter(
    (a) => a.isManual && a.isTopFifteen && a.section === "international"
  );
  pinnedIntl.forEach((a) => usedIds.add(a.id));
  const geopoliticalCats = [
    "World & Geopolitics",
    "World Power",
    "International Law",
    "Practice & Courts"
  ];
  const intlStrictGeo = cleared.filter(
    (a) => a.section === "international" && !usedIds.has(a.id) && geopoliticalCats.includes(a.category)
  ).sort((a, b) => {
    const aTime = new Date(a.publishedAt).getTime();
    const bTime = new Date(b.publishedAt).getTime();
    const aBoost = a.category === "World Power" || a.category === "World & Geopolitics" ? 36e5 * 8 : 36e5 * 4;
    const bBoost = b.category === "World Power" || b.category === "World & Geopolitics" ? 36e5 * 8 : 36e5 * 4;
    return bTime + bBoost - (aTime + aBoost);
  });
  const intlFallback = cleared.filter((a) => a.section === "international" && !usedIds.has(a.id)).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  const neededIntl = Math.max(0, 5 - pinnedIntl.length);
  const pickedGeo = pickDiversePool(intlStrictGeo, neededIntl, usedIds);
  const pickedFallback = pickedGeo.length < neededIntl ? pickDiversePool(intlFallback, neededIntl - pickedGeo.length, usedIds) : [];
  const top5Intl = [...pinnedIntl.slice(0, 5), ...pickedGeo, ...pickedFallback].slice(0, 5);
  const combinedTop15 = [...top10Nepal, ...top5Intl];
  const rankById = /* @__PURE__ */ new Map();
  combinedTop15.forEach((item, idx) => {
    rankById.set(item.id, idx + 1);
  });
  return cleared.map((a) => {
    const rank = rankById.get(a.id);
    if (rank !== void 0) {
      return { ...a, isTopFifteen: true, topFifteenRank: rank };
    }
    return a;
  });
}
var activeSyncPromise = null;
async function runRssSync(perFeedTimeoutMs = 3e3) {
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
          result: await fetchSingleFeed(feed, perFeedTimeoutMs)
        }))
      );
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const manualArticles = store.articles.filter((a) => a.isManual);
      const existingRssById = /* @__PURE__ */ new Map();
      for (const art of store.articles) {
        if (!art.isManual) existingRssById.set(art.id, art);
      }
      const freshRssMap = new Map(existingRssById);
      for (const { feed, result } of results) {
        const feedTarget = store.feeds.find((f) => f.id === feed.id);
        if (feedTarget) {
          feedTarget.lastFetchedAt = nowIso;
          if (result.error) {
            feedTarget.lastStatus = "error";
            feedTarget.lastError = result.error;
            feedTarget.lastCount = 0;
          } else {
            feedTarget.lastStatus = "ok";
            feedTarget.lastError = void 0;
            feedTarget.lastCount = result.articles.length;
          }
        }
        for (const item of result.articles) {
          if (!freshRssMap.has(item.id)) {
            addedCount += 1;
          }
          freshRssMap.set(item.id, item);
        }
      }
      const allRss = Array.from(freshRssMap.values()).sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      const nepalRss = allRss.filter((a) => a.section === "nepal").slice(0, 220);
      const intlRss = allRss.filter((a) => a.section === "international").slice(0, 220);
      const combined = [...manualArticles, ...nepalRss, ...intlRss].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      const ranked = assignDailyTopFifteen(combined);
      store.articles = ranked;
      store.syncMeta.lastSyncedAt = nowIso;
      store.syncMeta.nextSyncAt = new Date(
        Date.now() + store.syncMeta.syncIntervalMinutes * 60 * 1e3
      ).toISOString();
      store.syncMeta.isSyncing = false;
      await saveStore(store);
      return { added: addedCount, total: store.articles.length };
    } finally {
      activeSyncPromise = null;
    }
  })();
  return activeSyncPromise;
}
async function recalculateTopFifteen() {
  const store = await loadStore();
  store.articles = assignDailyTopFifteen(store.articles);
  await saveStore(store);
}

// server/apiHandler.ts
var STALE_SYNC_MS = 55 * 60 * 1e3;
var MAX_JSON_BODY_BYTES = 1024 * 1024;
var lastManualSyncAt = 0;
function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}
function isValidSection(val) {
  return val === "nepal" || val === "international";
}
function isValidCategory(section, val) {
  if (typeof val !== "string") return false;
  return section === "nepal" ? NEPAL_CATEGORIES.includes(val) : INTERNATIONAL_CATEGORIES.includes(val);
}
function generateQuizFromArticles(articles) {
  const pool = articles.slice(0, 40);
  if (pool.length < 3) return [];
  const questions = [];
  const usedIds = /* @__PURE__ */ new Set();
  for (const article of pool) {
    if (questions.length >= 5) break;
    if (usedIds.has(article.id)) continue;
    usedIds.add(article.id);
    const sameSectionCats = article.section === "nepal" ? [...NEPAL_CATEGORIES] : [...INTERNATIONAL_CATEGORIES];
    const distractors = sameSectionCats.filter((c) => c !== article.category).slice(0, 3);
    const options = [article.category, ...distractors];
    const seed = article.id.charCodeAt(article.id.length - 1) % options.length;
    const rotated = [...options.slice(seed), ...options.slice(0, seed)];
    const correctIndex = rotated.indexOf(article.category);
    const sectionLabel = article.section === "nepal" ? "Nepal National Desk" : "International Desk";
    questions.push({
      id: `quiz-${article.id}`,
      prompt: `From today's ${sectionLabel} (${article.sourceName}), which editorial desk best classifies: "${article.title}"?`,
      options: rotated,
      correctIndex,
      explanation: article.academicTakeaway || `Published under ${article.category} by ${article.sourceName}.`,
      category: article.category,
      relatedArticleId: article.id
    });
  }
  return questions;
}
async function parseJsonBody(req) {
  const raw = await req.text();
  if (!raw) return {};
  if (Buffer.byteLength(raw, "utf-8") > MAX_JSON_BODY_BYTES) {
    throw new Error("PAYLOAD_TOO_LARGE");
  }
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed;
  }
  return {};
}
function normalizeApiPath(rawUrl) {
  const url = new URL(rawUrl, "http://localhost");
  let pathname = url.pathname;
  if (pathname.startsWith("/.netlify/functions/api")) {
    pathname = "/api" + pathname.slice("/.netlify/functions/api".length);
  }
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }
  return { pathname, searchParams: url.searchParams };
}
async function handleApiRequest(req) {
  const method = req.method.toUpperCase();
  const { pathname, searchParams } = normalizeApiPath(req.url);
  try {
    if (method === "GET" && pathname === "/api/news") {
      let store = await loadStore();
      const lastSyncTime = store.syncMeta.lastSyncedAt ? new Date(store.syncMeta.lastSyncedAt).getTime() : 0;
      const isStale = !lastSyncTime || Date.now() - lastSyncTime > STALE_SYNC_MS;
      if (store.articles.length === 0 || isStale) {
        await runRssSync(3e3);
        store = await loadStore();
      }
      const section = searchParams.get("section") || "all";
      const category = searchParams.get("category") || "all";
      const query = (searchParams.get("q") || "").trim().toLowerCase();
      let filtered = store.articles;
      if (section === "nepal" || section === "international") {
        filtered = filtered.filter((a) => a.section === section);
      }
      if (category !== "all") {
        filtered = filtered.filter((a) => a.category === category);
      }
      if (query) {
        filtered = filtered.filter(
          (a) => a.title.toLowerCase().includes(query) || a.titleNe && a.titleNe.toLowerCase().includes(query) || a.summary.toLowerCase().includes(query) || a.sourceName.toLowerCase().includes(query) || a.category.toLowerCase().includes(query)
        );
      }
      const topFifteen = store.articles.filter((a) => a.isTopFifteen).sort((a, b) => (a.topFifteenRank ?? 99) - (b.topFifteenRank ?? 99)).slice(0, 15);
      const breaking = store.articles.filter((a) => a.isBreaking || a.isTopFifteen).slice(0, 10).map((a) => ({
        id: a.id,
        title: a.title,
        section: a.section,
        sourceName: a.sourceName
      }));
      return jsonResponse({
        articles: filtered,
        topFifteen,
        breaking,
        syncMeta: store.syncMeta,
        feeds: store.feeds
      });
    }
    if (method === "GET" && pathname === "/api/quiz") {
      try {
        const store = await loadStore();
        const questions = generateQuizFromArticles(store.articles);
        return jsonResponse({ questions });
      } catch {
        return jsonResponse({ questions: [] });
      }
    }
    if (method === "POST" && pathname === "/api/sync") {
      const now = Date.now();
      if (now - lastManualSyncAt < 1e4) {
        const store2 = await loadStore();
        return jsonResponse({
          added: 0,
          total: store2.articles.length,
          syncMeta: store2.syncMeta,
          feeds: store2.feeds,
          throttled: true
        });
      }
      lastManualSyncAt = now;
      const summary = await runRssSync(3200);
      const store = await loadStore();
      return jsonResponse({
        ...summary,
        total: store.articles.length,
        syncMeta: store.syncMeta,
        feeds: store.feeds
      });
    }
    if (method === "GET" && pathname === "/api/auth/status") {
      const status = await isAdminConfigured();
      return jsonResponse(status);
    }
    if (method === "POST" && pathname === "/api/auth/setup") {
      const body = await parseJsonBody(req);
      const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
      if (passcode.length < 6) {
        return jsonResponse({ error: "Passcode must be at least 6 characters." }, 400);
      }
      const ok = await claimFirstAdminPasscode(passcode);
      if (!ok) {
        return jsonResponse({ error: "Admin passcode is already configured." }, 409);
      }
      const token = await issueSessionToken();
      return jsonResponse({ token }, 201);
    }
    if (method === "POST" && pathname === "/api/auth/login") {
      const body = await parseJsonBody(req);
      const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
      if (!passcode) {
        return jsonResponse({ error: "Passcode is required." }, 400);
      }
      const valid = await verifyAdminPasscode(passcode);
      if (!valid) {
        return jsonResponse({ error: "Invalid passcode." }, 401);
      }
      const token = await issueSessionToken();
      return jsonResponse({ token });
    }
    if (method === "POST" && pathname === "/api/articles") {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const body = await parseJsonBody(req);
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const summary = typeof body.summary === "string" ? body.summary.trim() : "";
      const articleBody = typeof body.body === "string" ? body.body.trim() : "";
      const section = body.section;
      const category = body.category;
      if (!title || title.length > 240) {
        return jsonResponse({ error: "A concise headline (1\u2013240 characters) is required." }, 400);
      }
      if (!isValidSection(section) || !isValidCategory(section, category)) {
        return jsonResponse({ error: "Valid section and category are required." }, 400);
      }
      if (!summary && !articleBody) {
        return jsonResponse({ error: "Provide a summary or article body." }, 400);
      }
      const sourceUrl = typeof body.sourceUrl === "string" && /^https?:\/\//i.test(body.sourceUrl.trim()) ? body.sourceUrl.trim() : void 0;
      const fullText = articleBody || summary;
      const words = fullText.split(/\s+/).filter(Boolean).length;
      const newArticle = {
        id: `manual-${crypto3.randomUUID().slice(0, 10)}`,
        title,
        titleNe: typeof body.titleNe === "string" && body.titleNe.trim() ? body.titleNe.trim() : void 0,
        summary: summary || (fullText.length > 240 ? `${fullText.slice(0, 237)}...` : fullText),
        body: fullText,
        section,
        category,
        sourceName: typeof body.sourceName === "string" && body.sourceName.trim() ? body.sourceName.trim() : "Editorial Desk",
        sourceUrl,
        author: typeof body.author === "string" && body.author.trim() ? body.author.trim() : "Personal Desk",
        language: body.language === "ne" || body.language === "bilingual" || body.language === "en" ? body.language : /[\u0900-\u097F]/.test(title) ? "ne" : "en",
        publishedAt: (/* @__PURE__ */ new Date()).toISOString(),
        readTimeMinutes: Math.max(1, Math.ceil(words / 180)),
        isManual: true,
        isTopFifteen: Boolean(body.isTopFifteen),
        isBreaking: Boolean(body.isBreaking),
        academicTakeaway: typeof body.academicTakeaway === "string" && body.academicTakeaway.trim() ? body.academicTakeaway.trim() : void 0,
        legalReference: typeof body.legalReference === "string" && body.legalReference.trim() ? body.legalReference.trim() : void 0
      };
      const store = await loadStore();
      store.articles.unshift(newArticle);
      await saveStore(store);
      await recalculateTopFifteen();
      return jsonResponse({ article: newArticle }, 201);
    }
    if (method === "PUT" && pathname.startsWith("/api/articles/")) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const id = decodeURIComponent(pathname.slice("/api/articles/".length));
      const store = await loadStore();
      const idx = store.articles.findIndex((a) => a.id === id);
      if (idx === -1) {
        return jsonResponse({ error: "Article not found." }, 404);
      }
      const existing = store.articles[idx];
      const body = await parseJsonBody(req);
      const nextSection = isValidSection(body.section) ? body.section : existing.section;
      const nextCategory = isValidCategory(nextSection, body.category) ? body.category : existing.category;
      const updated = {
        ...existing,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : existing.title,
        titleNe: typeof body.titleNe === "string" ? body.titleNe.trim() || void 0 : existing.titleNe,
        summary: typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : existing.summary,
        body: typeof body.body === "string" && body.body.trim() ? body.body.trim() : existing.body,
        section: nextSection,
        category: nextCategory,
        isTopFifteen: typeof body.isTopFifteen === "boolean" ? body.isTopFifteen : existing.isTopFifteen,
        isBreaking: typeof body.isBreaking === "boolean" ? body.isBreaking : existing.isBreaking,
        academicTakeaway: typeof body.academicTakeaway === "string" ? body.academicTakeaway.trim() || void 0 : existing.academicTakeaway,
        legalReference: typeof body.legalReference === "string" ? body.legalReference.trim() || void 0 : existing.legalReference
      };
      store.articles[idx] = updated;
      await saveStore(store);
      await recalculateTopFifteen();
      return jsonResponse({ article: updated });
    }
    if (method === "DELETE" && pathname.startsWith("/api/articles/")) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const id = decodeURIComponent(pathname.slice("/api/articles/".length));
      const store = await loadStore();
      const prevLen = store.articles.length;
      store.articles = store.articles.filter((a) => a.id !== id);
      if (store.articles.length === prevLen) {
        return jsonResponse({ error: "Article not found." }, 404);
      }
      await saveStore(store);
      await recalculateTopFifteen();
      return jsonResponse({ deleted: true });
    }
    if (method === "POST" && pathname === "/api/feeds") {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const body = await parseJsonBody(req);
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
      const section = body.section;
      const defaultCategory = body.defaultCategory;
      const language = body.language === "ne" ? "ne" : "en";
      if (!name || !rawUrl) {
        return jsonResponse({ error: "Feed name and RSS URL are required." }, 400);
      }
      if (!isValidSection(section) || !isValidCategory(section, defaultCategory)) {
        return jsonResponse({ error: "Valid section and default category are required." }, 400);
      }
      const urlCheck = await validatePublicHttpUrl(rawUrl);
      if (!urlCheck.ok) {
        return jsonResponse({ error: urlCheck.reason }, 400);
      }
      const store = await loadStore();
      const duplicate = store.feeds.some(
        (f) => f.url.toLowerCase() === urlCheck.url.toString().toLowerCase()
      );
      if (duplicate) {
        return jsonResponse({ error: "This RSS feed URL is already registered." }, 409);
      }
      const newFeed = {
        id: `feed-${crypto3.randomUUID().slice(0, 8)}`,
        name,
        url: urlCheck.url.toString(),
        section,
        defaultCategory,
        language,
        enabled: true,
        lastStatus: "pending"
      };
      store.feeds.push(newFeed);
      await saveStore(store);
      return jsonResponse({ feed: newFeed }, 201);
    }
    if (method === "PATCH" && pathname.startsWith("/api/feeds/")) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const id = decodeURIComponent(pathname.slice("/api/feeds/".length));
      const store = await loadStore();
      const feed = store.feeds.find((f) => f.id === id);
      if (!feed) {
        return jsonResponse({ error: "Feed not found." }, 404);
      }
      const body = await parseJsonBody(req);
      if (typeof body.enabled === "boolean") {
        feed.enabled = body.enabled;
      }
      await saveStore(store);
      return jsonResponse({ feed });
    }
    if (method === "DELETE" && pathname.startsWith("/api/feeds/")) {
      const authError = await verifyBearerAuth(req);
      if (authError) return authError;
      const id = decodeURIComponent(pathname.slice("/api/feeds/".length));
      const store = await loadStore();
      const before = store.feeds.length;
      store.feeds = store.feeds.filter((f) => f.id !== id);
      if (store.feeds.length === before) {
        return jsonResponse({ error: "Feed not found." }, 404);
      }
      await saveStore(store);
      return jsonResponse({ deleted: true });
    }
    return jsonResponse({ error: "API route not found." }, 404);
  } catch (err) {
    if (err instanceof Error && err.message === "PAYLOAD_TOO_LARGE") {
      return jsonResponse({ error: "Request payload too large." }, 413);
    }
    if (err instanceof SyntaxError) {
      return jsonResponse({ error: "Invalid JSON request body." }, 400);
    }
    console.error(`Error in ${method} ${pathname}:`, err);
    return jsonResponse({ error: "Internal server error." }, 500);
  }
}

// server/app.ts
function createApiApp() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(["/api", "/.netlify/functions/api"], async (req, res) => {
    try {
      const host = req.headers.host || "localhost";
      const url = new URL(req.originalUrl, `http://${host}`);
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === "string") {
          headers.set(key, value);
        } else if (Array.isArray(value)) {
          headers.set(key, value.join(", "));
        }
      }
      const hasBody = req.method !== "GET" && req.method !== "HEAD";
      let body;
      if (hasBody && req.body !== void 0) {
        body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
        headers.delete("content-length");
      }
      const webReq = new Request(url.toString(), {
        method: req.method,
        headers,
        body
      });
      const webRes = await handleApiRequest(webReq);
      res.status(webRes.status);
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const text = await webRes.text();
      res.send(text);
    } catch (err) {
      console.error("Express API bridge error:", err);
      res.status(500).json({ error: "Internal server error." });
    }
  });
  return app;
}

// server.ts
var PORT = Number(process.env.PORT) || 3e3;
var HOURLY_MS = 60 * 60 * 1e3;
async function startServer() {
  const app = createApiApp();
  const initialStore = await loadStore();
  if (!initialStore.syncMeta.nextSyncAt) {
    initialStore.syncMeta.nextSyncAt = new Date(Date.now() + HOURLY_MS).toISOString();
    await saveStore(initialStore);
  }
  runRssSync(7e3).catch((err) => {
    console.error("Initial RSS sync error:", err);
  });
  const syncTimer = setInterval(() => {
    runRssSync(7e3).catch((err) => {
      console.error("Scheduled hourly RSS sync error:", err);
    });
  }, HOURLY_MS);
  syncTimer.unref();
  const httpServer = http.createServer(app);
  const isCompiledServer = process.argv[1]?.endsWith("server.js") ?? false;
  const isProd = (isCompiledServer || process.env.NODE_ENV === "production") && fs2.existsSync(path2.resolve("dist"));
  if (isProd) {
    const distPath = path2.resolve("dist");
    app.use(express2.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Prek's News Updater server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
