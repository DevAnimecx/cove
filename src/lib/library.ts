import type { ReadLaterItem } from './types';

/**
 * Pure local Library helpers: merge saved Read Later items with cached
 * Discover articles, search their stored text, and build standalone exports.
 * No network access and no remote content are involved.
 */

export interface CachedArticleInput {
  url: string;
  title: string;
  publisher?: string;
  domain?: string;
  contentHtml?: string;
  readingTimeMin?: number;
  publishedAt?: number;
}

export interface LibraryEntry {
  id: string;
  url: string;
  title: string;
  domain: string;
  source: 'readLater' | 'cache';
  text: string;
  note: string;
  tags: string[];
  read: boolean;
  addedAt: number;
  readingTimeMin?: number;
  hasOfflineCopy: boolean;
  html?: string;
  /** Present when the entry came from Read Later so the reader can mark state. */
  readLaterId?: string;
}

export interface LibrarySearchOptions {
  tag?: string;
  unreadOnly?: boolean;
}

export interface LibrarySearchResult {
  entry: LibraryEntry;
  snippet: string;
}

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”'
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const isHex = code[1]?.toLowerCase() === 'x';
      const value = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (Number.isFinite(value) && value > 0 && value <= 0x10ffff) {
        try {
          return String.fromCodePoint(value);
        } catch {
          return ' ';
        }
      }
      return ' ';
    }
    return HTML_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** Converts stored article HTML into searchable plain text. */
export function stripHtmlToText(html: string): string {
  if (!html) return '';
  const withoutBlocks = html
    .replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const spaced = withoutBlocks
    .replace(/<\/?(p|div|br|li|ul|ol|h[1-6]|blockquote|pre|figure|figcaption|tr|td|th)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(spaced).replace(/\s+/g, ' ').trim();
}

export function normalizeLibraryTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .slice(0, 40);
}

export function sanitizeLibraryTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const value of raw) {
    if (typeof value !== 'string') continue;
    const tag = normalizeLibraryTag(value);
    if (!tag || out.includes(tag)) continue;
    out.push(tag);
    if (out.length >= 20) break;
  }
  return out;
}

export function toggleLibraryTag(tags: string[], raw: string): string[] {
  const tag = normalizeLibraryTag(raw);
  if (!tag) return sanitizeLibraryTags(tags);
  const clean = sanitizeLibraryTags(tags);
  return clean.includes(tag) ? clean.filter((item) => item !== tag) : [...clean, tag].slice(0, 20);
}

/** Normalizes URLs for deduplication between Read Later and the article cache. */
export function libraryUrlKey(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = '';
    const path = url.pathname.replace(/\/+$/, '') || '/';
    return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
  } catch {
    return raw.trim().toLowerCase();
  }
}

function displayDomain(rawUrl: string, explicit?: string): string {
  if (explicit?.trim()) return explicit.trim();
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

/** Merges Read Later items with cached Discover articles into one local index. */
export function buildLibraryEntries(
  readLater: ReadLaterItem[],
  cachedArticles: CachedArticleInput[] = []
): LibraryEntry[] {
  const entries = new Map<string, LibraryEntry>();

  for (const item of readLater) {
    const key = libraryUrlKey(item.url);
    const text = stripHtmlToText(item.contentHtml || '');
    entries.set(key, {
      id: item.id,
      readLaterId: item.id,
      url: item.url,
      title: item.title || item.domain || displayDomain(item.url),
      domain: item.domain || displayDomain(item.url, item.siteName),
      source: 'readLater',
      text: [item.description || '', text].filter(Boolean).join(' ').trim(),
      note: item.note || '',
      tags: sanitizeLibraryTags(item.tags),
      read: Boolean(item.read),
      addedAt: item.addedAt,
      readingTimeMin: item.readingTimeMin,
      hasOfflineCopy: Boolean(item.contentHtml && item.contentHtml.length > 60),
      html: item.contentHtml
    });
  }

  for (const article of cachedArticles) {
    if (!article?.url || !article.title) continue;
    const key = libraryUrlKey(article.url);
    const text = stripHtmlToText(article.contentHtml || '');
    const existing = entries.get(key);
    if (existing) {
      if (!existing.hasOfflineCopy && text) {
        existing.text = [existing.text, text].filter(Boolean).join(' ').trim();
        existing.hasOfflineCopy = true;
        existing.html = existing.html || article.contentHtml;
      }
      if (!existing.readingTimeMin && article.readingTimeMin) {
        existing.readingTimeMin = article.readingTimeMin;
      }
      continue;
    }
    entries.set(key, {
      id: `cache:${key}`,
      url: article.url,
      title: article.title,
      domain: displayDomain(article.url, article.domain || article.publisher),
      source: 'cache',
      text,
      note: '',
      tags: [],
      read: false,
      addedAt: article.publishedAt || Date.now(),
      readingTimeMin: article.readingTimeMin,
      hasOfflineCopy: Boolean(article.contentHtml && article.contentHtml.length > 60),
      html: article.contentHtml
    });
  }

  return [...entries.values()];
}

export function allLibraryTags(entries: LibraryEntry[]): string[] {
  const tags = new Set<string>();
  for (const entry of entries) {
    for (const tag of entry.tags) tags.add(tag);
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function extractLibrarySnippet(text: string, query: string, radius = 72): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
  if (tokens.length === 0) return clean.length > 180 ? `${clean.slice(0, 177)}…` : clean;
  const lower = clean.toLowerCase();
  let first = -1;
  for (const token of tokens) {
    const idx = lower.indexOf(token);
    if (idx >= 0 && (first === -1 || idx < first)) first = idx;
  }
  if (first < 0) return clean.length > 180 ? `${clean.slice(0, 177)}…` : clean;
  const start = Math.max(0, first - radius);
  const end = Math.min(clean.length, first + radius + tokens[0].length);
  return `${start > 0 ? '…' : ''}${clean.slice(start, end).trim()}${end < clean.length ? '…' : ''}`;
}

/**
 * Searches the local index. All whitespace-separated query tokens must match
 * somewhere in title, domain, note, tags, or stored article text. Results are
 * ranked by match location, then recency.
 */
export function searchLibrary(
  entries: LibraryEntry[],
  query: string,
  options: LibrarySearchOptions = {}
): LibrarySearchResult[] {
  const tag = options.tag ? normalizeLibraryTag(options.tag) : '';
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const results: { entry: LibraryEntry; score: number; snippet: string }[] = [];
  for (const entry of entries) {
    if (tag && !entry.tags.includes(tag)) continue;
    if (options.unreadOnly && entry.read) continue;

    const title = entry.title.toLowerCase();
    const domain = entry.domain.toLowerCase();
    const note = entry.note.toLowerCase();
    const tags = entry.tags.join(' ').toLowerCase();
    const text = entry.text.toLowerCase();
    const haystack = `${title} ${domain} ${note} ${tags} ${text}`;

    if (tokens.some((token) => !haystack.includes(token))) continue;

    let score = 0;
    for (const token of tokens) {
      if (title.includes(token)) score += 12;
      if (tags.includes(token)) score += 6;
      if (domain.includes(token)) score += 4;
      if (note.includes(token)) score += 3;
      if (text.includes(token)) score += 1;
    }
    const snippetSource = entry.text || entry.note || entry.title;
    results.push({
      entry,
      score,
      snippet: extractLibrarySnippet(snippetSource, query)
    });
  }

  results.sort(
    (a, b) =>
      b.score - a.score ||
      b.entry.addedAt - a.entry.addedAt ||
      a.entry.title.localeCompare(b.entry.title)
  );
  return results.map(({ entry, snippet }) => ({ entry, snippet }));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Removes active content from article HTML before it is written into a
 * standalone exported file (which is opened outside Cove's SafeHtml whitelist).
 */
export function sanitizeStandaloneHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed|form|link|meta)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|link|meta)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2');
}

export interface ArticleExportInput {
  title: string;
  byline?: string;
  siteName?: string;
  url?: string;
  publishedAt?: number;
  contentHtml?: string;
}

/** Builds a standalone, printable HTML document for a saved article. */
export function buildArticleExportHtml(article: ArticleExportInput): string {
  const title = escapeHtml(article.title || 'Untitled article');
  const site = article.siteName ? escapeHtml(article.siteName) : '';
  const byline = article.byline ? escapeHtml(article.byline) : '';
  const url = article.url && /^https?:\/\//i.test(article.url) ? escapeHtml(article.url) : '';
  const date =
    article.publishedAt && Number.isFinite(article.publishedAt)
      ? escapeHtml(new Date(article.publishedAt).toISOString().slice(0, 10))
      : '';
  const meta = [site, byline, date].filter(Boolean).join(' · ');
  const body = sanitizeStandaloneHtml(article.contentHtml || '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; line-height: 1.65; color: #1d2430; background: #fbfaf7; margin: 0; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 24px 72px; }
  header { border-bottom: 1px solid #d9d4c8; margin-bottom: 28px; padding-bottom: 18px; }
  h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 10px; }
  .meta { color: #5c6470; font-size: 0.9rem; }
  .meta a { color: inherit; }
  img { max-width: 100%; height: auto; }
  blockquote { border-left: 3px solid #b9b2a2; margin-left: 0; padding-left: 18px; color: #414a57; }
  pre { white-space: pre-wrap; }
  @media print { body { background: #fff; } main { padding: 0; max-width: none; } }
</style>
</head>
<body>
<main>
<header>
<h1>${title}</h1>
<p class="meta">${meta}${meta && url ? ' · ' : ''}${url ? `<a href="${url}">${url}</a>` : ''}</p>
</header>
${body || '<p>No offline article text was stored for this item.</p>'}
</main>
</body>
</html>`;
}
