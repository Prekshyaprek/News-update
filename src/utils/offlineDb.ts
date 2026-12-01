import type {NewsArticle, StudyNote, SyncMeta} from '../types/news';

const DB_NAME = 'himalayan-dispatch-offline';
const DB_VERSION = 1;

const STORE_SNAPSHOT = 'snapshot';
const STORE_SAVED_ARTICLES = 'saved_articles';
const STORE_STUDY_NOTES = 'study_notes';

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SNAPSHOT)) {
        db.createObjectStore(STORE_SNAPSHOT, {keyPath: 'key'});
      }
      if (!db.objectStoreNames.contains(STORE_SAVED_ARTICLES)) {
        db.createObjectStore(STORE_SAVED_ARTICLES, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_STUDY_NOTES)) {
        db.createObjectStore(STORE_STUDY_NOTES, {keyPath: 'id'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineFeedSnapshot(articles: NewsArticle[], syncMeta: SyncMeta): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOT, 'readwrite');
      tx.objectStore(STORE_SNAPSHOT).put({
        key: 'latest',
        articles,
        syncMeta,
        cachedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export async function loadOfflineFeedSnapshot(): Promise<{
  articles: NewsArticle[];
  syncMeta: SyncMeta | null;
  cachedAt: string | null;
}> {
  try {
    const db = await openOfflineDb();
    const record = await new Promise<{
      articles: NewsArticle[];
      syncMeta: SyncMeta | null;
      cachedAt: string | null;
    }>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOT, 'readonly');
      const req = tx.objectStore(STORE_SNAPSHOT).get('latest');
      req.onsuccess = () => {
        const val = req.result;
        if (!val) {
          resolve({articles: [], syncMeta: null, cachedAt: null});
        } else {
          resolve({
            articles: Array.isArray(val.articles) ? val.articles : [],
            syncMeta: val.syncMeta ?? null,
            cachedAt: val.cachedAt ?? null,
          });
        }
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return {articles: [], syncMeta: null, cachedAt: null};
  }
}

export async function getSavedArticles(): Promise<NewsArticle[]> {
  try {
    const db = await openOfflineDb();
    const items = await new Promise<NewsArticle[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SAVED_ARTICLES, 'readonly');
      const req = tx.objectStore(STORE_SAVED_ARTICLES).getAll();
      req.onsuccess = () => resolve((req.result as NewsArticle[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  } catch {
    return [];
  }
}

export async function toggleSavedArticle(article: NewsArticle): Promise<boolean> {
  const db = await openOfflineDb();
  const saved = await new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction(STORE_SAVED_ARTICLES, 'readwrite');
    const store = tx.objectStore(STORE_SAVED_ARTICLES);
    const getReq = store.get(article.id);
    getReq.onsuccess = () => {
      if (getReq.result) {
        store.delete(article.id);
        tx.oncomplete = () => resolve(false);
      } else {
        store.put({...article});
        tx.oncomplete = () => resolve(true);
      }
    };
    getReq.onerror = () => reject(getReq.error);
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return saved;
}

export async function getStudyNotes(): Promise<StudyNote[]> {
  try {
    const db = await openOfflineDb();
    const items = await new Promise<StudyNote[]>((resolve, reject) => {
      const tx = db.transaction(STORE_STUDY_NOTES, 'readonly');
      const req = tx.objectStore(STORE_STUDY_NOTES).getAll();
      req.onsuccess = () => resolve((req.result as StudyNote[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch {
    return [];
  }
}

export async function saveStudyNote(note: StudyNote): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_STUDY_NOTES, 'readwrite');
    tx.objectStore(STORE_STUDY_NOTES).put(note);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function deleteStudyNote(id: string): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_STUDY_NOTES, 'readwrite');
    tx.objectStore(STORE_STUDY_NOTES).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
