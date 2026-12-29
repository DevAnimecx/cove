import type { CaptureItem, CaptureKind } from './types';

/**
 * Pure Quick Capture helpers. Nothing here touches storage or the network.
 * Inputs are treated as untrusted text: links are normalized to credential-free
 * http(s) URLs and everything else stays plain text.
 */

export const MAX_CAPTURES = 500;
export const MAX_CAPTURE_TEXT = 2000;

const KIND_PREFIX = /^(task|todo|note|link)\s*:\s*/i;

export function normalizeCaptureUrl(raw: string): string | null {
  let candidate = raw.trim();
  if (!candidate) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+(?::\d+)?(?:[/?#]|$)/i.test(candidate)) return null;
    candidate = `https://${candidate}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    if (!url.hostname || !url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export interface CaptureLink {
  url: string;
  label: string;
}

/**
 * Finds an http(s) URL inside free-form text. The whole string is tried first,
 * then individual whitespace-delimited tokens (trimming common wrapping
 * punctuation) so "Article title https://example.com/a" works.
 */
export function findCaptureLink(raw: string): CaptureLink | null {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return null;
  const direct = normalizeCaptureUrl(text);
  if (direct) return { url: direct, label: '' };
  const tokens = text.split(/\s+/).filter(Boolean);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const cleaned = tokens[i].replace(/^[<("']+/, '').replace(/[>)"'.,;:]+$/, '');
    if (!cleaned) continue;
    const url = normalizeCaptureUrl(cleaned);
    if (!url) continue;
    if (tokens.length === 1) return { url, label: '' };
    const label = tokens
      .filter((_, index) => index !== i)
      .join(' ')
      .trim()
      .slice(0, MAX_CAPTURE_TEXT);
    return { url, label };
  }
  return null;
}

export interface ParsedCapture {
  kind: CaptureKind;
  text: string;
  url?: string;
}

/**
 * Parses captured text. An explicit `kind:` prefix wins over the selector,
 * except that a link capture must always resolve to a valid http(s) URL.
 */
export function parseCaptureInput(raw: string, forcedKind?: CaptureKind): ParsedCapture | null {
  let text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return null;

  let prefixKind: CaptureKind | null = null;
  const match = text.match(KIND_PREFIX);
  if (match) {
    const key = match[1].toLowerCase();
    prefixKind = key === 'todo' ? 'task' : (key as CaptureKind);
    text = text.slice(match[0].length).trim();
  }
  if (!text) return null;

  const explicit = prefixKind ?? forcedKind;
  const kind: CaptureKind =
    explicit ?? (normalizeCaptureUrl(text) ? 'link' : 'task');
  if (kind === 'link') {
    const found = findCaptureLink(text);
    if (!found) return null;
    return { kind, text: (found.label || found.url).slice(0, MAX_CAPTURE_TEXT), url: found.url };
  }
  return { kind, text: text.slice(0, MAX_CAPTURE_TEXT) };
}

/** Markdown checklist line used when a captured task lands in a note. */
export function captureChecklistLine(text: string): string {
  return `- [ ] ${text.trim()}`;
}

/** Short, safe note title derived from the first line of captured text. */
export function captureNoteTitle(text: string): string {
  const firstLine = text.trim().split(/\r?\n/)[0]?.trim() ?? '';
  if (!firstLine) return 'Captured note';
  return firstLine.length > 60 ? `${firstLine.slice(0, 59).trimEnd()}…` : firstLine;
}

/** Appends a captured task to an existing note body without losing existing content. */
export function appendChecklistToNote(existingContent: string, text: string): string {
  return `${existingContent.trim()}\n${captureChecklistLine(text)}`.trim();
}

/** Builds the value appended when a link capture is sent to Read Later. */
export function captureLinkNote(item: CaptureItem): string | undefined {
  if (item.kind !== 'link' || !item.url) return undefined;
  const label = item.text && item.text !== item.url ? item.text : '';
  return label ? label.slice(0, 500) : undefined;
}
