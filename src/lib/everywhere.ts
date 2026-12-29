import {
  captureChecklistLine,
  captureLinkNote,
  captureNoteTitle,
  normalizeCaptureUrl
} from './capture.ts';
import { createDefaultSettings } from './defaults.ts';
import { BACKUP_SCHEMA_VERSION, migrateSmartMemory, migrateStoredSettings } from './migrations.ts';
import {
  sanitizeCaptures,
  sanitizeCountdowns,
  sanitizeNotes,
  sanitizeQuickLinkGroups,
  sanitizeQuickLinks,
  sanitizeReadLater,
  sanitizeRssFeeds,
  sanitizeSessions
} from './validation.ts';
import type {
  CaptureItem,
  CountdownItem,
  CoveFullExport,
  CoveSettings,
  NoteItem,
  QuickLinkGroup,
  QuickLinkItem,
  ReadLaterItem,
  RssFeedSource,
  SmartEngineMemory,
  TabSession
} from './types.ts';

/**
 * Pure data helpers for the Everywhere PWA companion.
 *
 * Everywhere reads, captures, and writes the same local shapes as the
 * extension, and exchanges them only through explicit `CoveFullExport` JSON
 * files. Nothing here touches storage, the DOM, or the network.
 */

export const EVERYWHERE_BACKUP_LIMIT = 25_000_000;

/** The subset of Cove's local data that Everywhere can hold and round-trip. */
export interface EverywhereData {
  settings: CoveSettings;
  smartMemory?: SmartEngineMemory;
  quickLinkGroups: QuickLinkGroup[];
  quickLinks: QuickLinkItem[];
  notes: NoteItem[];
  captures: CaptureItem[];
  sessions: TabSession[];
  readLater: ReadLaterItem[];
  rssFeeds: RssFeedSource[];
  countdowns: CountdownItem[];
}

export interface EverywhereCounts {
  readLater: number;
  notes: number;
  captures: number;
  sessions: number;
}

export type EverywhereImportResult =
  | { ok: true; data: EverywhereData; counts: EverywhereCounts }
  | { ok: false; error: string };

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Stable-enough local id for user-created items (crypto is used when present). */
export function everywhereId(prefix: string, now = Date.now()): string {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${now.toString(36)}-${random}`;
}

export function createEmptyEverywhereData(): EverywhereData {
  return {
    settings: createDefaultSettings(),
    quickLinkGroups: [],
    quickLinks: [],
    notes: [],
    captures: [],
    sessions: [],
    readLater: [],
    rssFeeds: [],
    countdowns: []
  };
}

export function everywhereCounts(data: EverywhereData): EverywhereCounts {
  return {
    readLater: data.readLater.length,
    notes: data.notes.length,
    captures: data.captures.length,
    sessions: data.sessions.length
  };
}

/** Serializes Everywhere data into the same `CoveFullExport` shape as the extension. */
export function buildEverywhereExport(data: EverywhereData, now: number | Date = Date.now()): CoveFullExport {
  const exportedAt = (now instanceof Date ? now : new Date(now)).toISOString();
  const payload: CoveFullExport = {
    exportedAt,
    app: 'Cove',
    version: BACKUP_SCHEMA_VERSION,
    settings: cloneJson(data.settings),
    ...(data.smartMemory ? { smartMemory: cloneJson(data.smartMemory) } : {}),
    quickLinkGroups: cloneJson(data.quickLinkGroups),
    quickLinks: cloneJson(data.quickLinks),
    notes: cloneJson(data.notes),
    captures: cloneJson(data.captures),
    sessions: cloneJson(data.sessions),
    readLater: cloneJson(data.readLater),
    rssFeeds: cloneJson(data.rssFeeds),
    countdowns: cloneJson(data.countdowns)
  };
  return payload;
}

/**
 * Parses an untrusted Cove JSON export (from the extension or Everywhere).
 * Runs the same settings migration ladder and array validators as the
 * extension, and reports a concise count summary for confirmation UI.
 */
export function parseEverywhereImport(rawJson: string): EverywhereImportResult {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: 'Choose a Cove JSON backup file to import.' };
  }
  if (rawJson.length > EVERYWHERE_BACKUP_LIMIT) {
    return { ok: false, error: 'Backup is too large. Cove accepts files up to 25 MB.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Could not parse JSON backup.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Invalid Cove backup file.' };
  }

  const record = parsed as Partial<CoveFullExport>;
  if (
    record.app !== 'Cove' ||
    !record.settings ||
    typeof record.settings !== 'object' ||
    Array.isArray(record.settings)
  ) {
    return {
      ok: false,
      error: 'Invalid Cove backup file. Expected a Cove JSON export with settings.'
    };
  }

  const migrated = migrateStoredSettings(record.settings).settings;
  const settings = migrated.rooms.length > 0 ? migrated : createDefaultSettings();

  const data: EverywhereData = {
    settings,
    ...(record.smartMemory ? { smartMemory: migrateSmartMemory(record.smartMemory).memory } : {}),
    quickLinkGroups: sanitizeQuickLinkGroups(record.quickLinkGroups),
    quickLinks: sanitizeQuickLinks(record.quickLinks),
    notes: sanitizeNotes(record.notes),
    captures: sanitizeCaptures(record.captures),
    sessions: sanitizeSessions(record.sessions),
    readLater: sanitizeReadLater(record.readLater),
    rssFeeds: sanitizeRssFeeds(record.rssFeeds),
    countdowns: sanitizeCountdowns(record.countdowns)
  };

  return { ok: true, data, counts: everywhereCounts(data) };
}

/** Builds a Read Later item from a link capture, or null for non-link/invalid input. */
export function buildReadLaterFromCapture(capture: CaptureItem, now = Date.now()): ReadLaterItem | null {
  if (capture.kind !== 'link') return null;
  const url = normalizeCaptureUrl(capture.url || capture.text);
  if (!url) return null;
  let domain = 'web';
  try {
    domain = new URL(url).hostname.replace(/^www\./, '') || 'web';
  } catch {
    domain = 'web';
  }
  const label = capture.text && capture.text !== url ? capture.text : '';
  return {
    id: everywhereId('rl', now),
    url,
    title: (label || domain).slice(0, 300),
    domain,
    note: captureLinkNote(capture),
    addedAt: now,
    read: false
  };
}

/** Builds a local note from a task or note capture, or null for links. */
export function buildNoteFromCapture(capture: CaptureItem, now = Date.now()): NoteItem | null {
  if (capture.kind === 'link') return null;
  return {
    id: everywhereId('note', now),
    title: captureNoteTitle(capture.text).slice(0, 160),
    content:
      capture.kind === 'task' ? captureChecklistLine(capture.text) : capture.text,
    pinned: false,
    updatedAt: now
  };
}
