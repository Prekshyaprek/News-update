import type {NewsArticle} from '../types/news';

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatApaCitation(article: NewsArticle): string {
  const date = new Date(article.publishedAt);
  const formattedDate = Number.isNaN(date.getTime())
    ? 'n.d.'
    : date.toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'});
  const author = article.author?.trim() || article.sourceName;
  const urlPart = isSafeHttpUrl(article.sourceUrl) ? ` ${article.sourceUrl}` : '';
  return `${author}. (${formattedDate}). ${article.title}. ${article.sourceName}.${urlPart}`;
}

export function formatBluebookCitation(article: NewsArticle): string {
  const date = new Date(article.publishedAt);
  const formattedDate = Number.isNaN(date.getTime())
    ? 'n.d.'
    : date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
  const authorPrefix = article.author?.trim() ? `${article.author.trim()}, ` : '';
  const urlPart = isSafeHttpUrl(article.sourceUrl) ? `, ${article.sourceUrl}` : '';
  const refPart = article.legalReference ? ` [${article.legalReference}]` : '';
  return `${authorPrefix}${article.title}, ${article.sourceName} (${formattedDate})${refPart}${urlPart}.`;
}

export function formatOscolaCitation(article: NewsArticle): string {
  const date = new Date(article.publishedAt);
  const formattedDate = Number.isNaN(date.getTime())
    ? 'undated'
    : date.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const authorPrefix = article.author?.trim() ? `${article.author.trim()}, ` : '';
  const urlPart = isSafeHttpUrl(article.sourceUrl) ? ` <${article.sourceUrl}>` : '';
  return `${authorPrefix}'${article.title}' (${article.sourceName}, ${formattedDate})${urlPart}.`;
}
