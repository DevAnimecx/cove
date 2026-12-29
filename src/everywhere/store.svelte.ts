import { parseCaptureInput } from '../lib/capture';
import { createDefaultSettings } from '../lib/defaults';
import {
  buildEverywhereExport,
  buildNoteFromCapture,
  buildReadLaterFromCapture,
  createEmptyEverywhereData,
  everywhereCounts,
  everywhereId,
  parseEverywhereImport,
  type EverywhereCounts,
  type EverywhereData
} from '../lib/everywhere';
import { normalizeLibraryTag, toggleLibraryTag } from '../lib/library';
import { migrateSmartMemory, migrateStoredSettings } from '../lib/migrations';
import {
  idbGetReadLater,
  idbSaveAllReadLater,
  storageClearAll,
  storageGet,
  storageSet
} from '../lib/storage';
import type {
  CaptureItem,
  CaptureKind,
  CountdownItem,
  CoveSettings,
  NoteItem,
  QuickLinkGroup,
  QuickLinkItem,
  ReadLaterItem,
  ReaderSettings,
  RssFeedSource,
  SmartEngineMemory,
  TabSession
} from '../lib/types';
import {
  sanitizeCaptures,
  sanitizeCountdowns,
  sanitizeNotes,
  sanitizeQuickLinkGroups,
  sanitizeQuickLinks,
  sanitizeReadLater,
  sanitizeRssFeeds,
  sanitizeSessions
} from '../lib/validation';

/**
 * Everywhere local store.
 *
 * Uses the same `cove:` localStorage keys and IndexedDB `cove_local_db`
 * read-later store as the extension's web preview, so backup files and
 * every validator/migration stay shared. No extension APIs, no network.
 */

export interface PendingImport {
  data: EverywhereData;
  counts: EverywhereCounts;
  sourceName: string;
}

export function resolveEverywhereTheme(mode: CoveSettings['theme']): 'dark' | 'light' {
  if (mode === 'light') return 'light';
  if (
    mode === 'system' &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    return 'light';
  }
  return 'dark';
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

class EverywhereStore {
  loaded = $state(false);
  settings = $state<CoveSettings>(createDefaultSettings());
  notes = $state<NoteItem[]>([]);
  captures = $state<CaptureItem[]>([]);
  readLater = $state<ReadLaterItem[]>([]);

  toast = $state('');
  captureError = $state('');
  importError = $state('');
  pendingImport = $state<PendingImport | null>(null);
  lastImportSummary = $state('');

  private smartMemory: SmartEngineMemory | undefined;
  private quickLinkGroups: QuickLinkGroup[] = [];
  private quickLinks: QuickLinkItem[] = [];
  private sessions: TabSession[] = [];
  private rssFeeds: RssFeedSource[] = [];
  private countdowns: CountdownItem[] = [];
  private toastTimer: number | null = null;

  async init(): Promise<void> {
    if (this.loaded) return;
    const [
      rawSettings,
      rawNotes,
      rawCaptures,
      rawGroups,
      rawLinks,
      rawSessions,
      rawFeeds,
      rawCountdowns,
      rawSmart,
      savedReadLater
    ] = await Promise.all([
      storageGet<unknown>('settings', null),
      storageGet<unknown>('notes', null),
      storageGet<unknown>('captures', null),
      storageGet<unknown>('quickLinkGroups', null),
      storageGet<unknown>('quickLinks', null),
      storageGet<unknown>('sessions', null),
      storageGet<unknown>('rssFeeds', null),
      storageGet<unknown>('countdowns', null),
      storageGet<unknown>('smartMemory', null),
      idbGetReadLater([])
    ]);

    const migrated = migrateStoredSettings(rawSettings ?? undefined);
    this.settings = migrated.settings;
    if (rawSettings !== null && migrated.changed) {
      void storageSet('settings', this.settings);
    }
    this.readLater = migrated.resetReadLater ? [] : sanitizeReadLater(savedReadLater);
    if (migrated.resetReadLater) await idbSaveAllReadLater([]);
    this.notes = sanitizeNotes(rawNotes);
    this.captures = sanitizeCaptures(rawCaptures);
    this.quickLinkGroups = sanitizeQuickLinkGroups(rawGroups);
    this.quickLinks = sanitizeQuickLinks(rawLinks);
    this.sessions = sanitizeSessions(rawSessions);
    this.rssFeeds = sanitizeRssFeeds(rawFeeds);
    this.countdowns = sanitizeCountdowns(rawCountdowns);
    this.smartMemory = rawSmart ? migrateSmartMemory(rawSmart).memory : undefined;
    this.loaded = true;
    this.applyTheme();
  }

  applyTheme(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = resolveEverywhereTheme(this.settings.theme);
  }

  showToast(message: string): void {
    this.toast = message;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      if (this.toast === message) this.toast = '';
      this.toastTimer = null;
    }, 3200);
  }

  get counts(): EverywhereCounts {
    return { readLater: this.readLater.length, notes: this.notes.length, captures: this.captures.length, sessions: this.sessions.length };
  }

  /* ------------------------------------------------------------------ Notes */

  addNote(): string {
    const now = Date.now();
    const id = everywhereId('note', now);
    this.notes = [
      { id, title: 'Untitled note', content: '', pinned: false, updatedAt: now },
      ...this.notes
    ];
    void storageSet('notes', this.notes);
    return id;
  }

  updateNote(
    id: string,
    patch: { title?: string; content?: string; pinned?: boolean }
  ): void {
    const now = Date.now();
    this.notes = this.notes.map((note) => {
      if (note.id !== id) return note;
      const rawTitle = patch.title !== undefined ? patch.title.slice(0, 160) : note.title;
      // Keep a non-empty title in memory so stored/exported notes survive
      // sanitizeNotes(), while still allowing spaces while typing.
      const nextTitle = rawTitle.trim() ? rawTitle : 'Untitled note';
      return {
        ...note,
        title: nextTitle,
        content: patch.content !== undefined ? patch.content.slice(0, 100_000) : note.content,
        pinned: patch.pinned !== undefined ? patch.pinned : note.pinned,
        updatedAt: now
      };
    });
    void storageSet('notes', this.notes);
  }

  toggleNotePin(id: string): void {
    const note = this.notes.find((item) => item.id === id);
    if (!note) return;
    this.updateNote(id, { pinned: !note.pinned });
  }

  deleteNote(id: string): void {
    this.notes = this.notes.filter((note) => note.id !== id);
    void storageSet('notes', this.notes);
    this.showToast('Note deleted.');
  }

  /* --------------------------------------------------------------- Captures */

  addCapture(raw: string, forcedKind?: CaptureKind): boolean {
    const parsed = parseCaptureInput(raw, forcedKind);
    if (!parsed) {
      const wantsLink = forcedKind === 'link' || /^\s*link\s*:/i.test(raw);
      this.captureError = wantsLink
        ? 'Enter a valid http(s) link.'
        : 'Enter a task, note, or http(s) link.';
      return false;
    }
    this.captureError = '';
    const now = Date.now();
    const item: CaptureItem = {
      id: everywhereId('cap', now),
      kind: parsed.kind,
      text: parsed.text,
      createdAt: now
    };
    if (parsed.url) item.url = parsed.url;
    this.captures = [item, ...this.captures].slice(0, 500);
    void storageSet('captures', this.captures);
    return true;
  }

  toggleCaptureDone(id: string): void {
    this.captures = this.captures.map((item) =>
      item.id === id && item.kind === 'task' ? { ...item, done: !item.done } : item
    );
    void storageSet('captures', this.captures);
  }

  removeCapture(id: string): void {
    this.captures = this.captures.filter((item) => item.id !== id);
    void storageSet('captures', this.captures);
  }

  clearDoneCaptures(): void {
    this.captures = this.captures.filter((item) => !(item.kind === 'task' && item.done));
    void storageSet('captures', this.captures);
  }

  convertCaptureToNote(id: string): string | null {
    const capture = this.captures.find((item) => item.id === id);
    if (!capture) return null;
    const note = buildNoteFromCapture(capture);
    if (!note) return null;
    this.notes = [note, ...this.notes];
    this.captures = this.captures.filter((item) => item.id !== id);
    void Promise.all([storageSet('notes', this.notes), storageSet('captures', this.captures)]);
    this.showToast('Moved to Notes.');
    return note.id;
  }

  sendCaptureToReadLater(id: string): boolean {
    const capture = this.captures.find((item) => item.id === id);
    if (!capture) return false;
    const item = buildReadLaterFromCapture(capture);
    if (!item) return false;
    this.readLater = [item, ...this.readLater].slice(0, 500);
    this.captures = this.captures.filter((entry) => entry.id !== id);
    void idbSaveAllReadLater(this.readLater);
    void storageSet('captures', this.captures);
    this.showToast('Saved to Read Later.');
    return true;
  }

  /* -------------------------------------------------------------- Read Later */

  toggleReadLaterRead(id: string): void {
    this.readLater = this.readLater.map((item) =>
      item.id === id ? { ...item, read: !item.read } : item
    );
    void idbSaveAllReadLater(this.readLater);
  }

  removeReadLater(id: string): void {
    this.readLater = this.readLater.filter((item) => item.id !== id);
    void idbSaveAllReadLater(this.readLater);
    this.showToast('Removed from Read Later.');
  }

  updateReadLaterNote(id: string, note: string): void {
    const next = note.slice(0, 2000);
    this.readLater = this.readLater.map((item) =>
      item.id === id ? { ...item, note: next ? next : undefined } : item
    );
    void idbSaveAllReadLater(this.readLater);
  }

  addReadLaterTag(id: string, raw: string): void {
    const tag = normalizeLibraryTag(raw);
    if (!tag) return;
    this.readLater = this.readLater.map((item) => {
      if (item.id !== id) return item;
      const next = toggleLibraryTag(item.tags || [], tag);
      return { ...item, tags: next.includes(tag) ? next : item.tags };
    });
    void idbSaveAllReadLater(this.readLater);
  }

  removeReadLaterTag(id: string, tag: string): void {
    this.readLater = this.readLater.map((item) => {
      if (item.id !== id) return item;
      const next = (item.tags || []).filter((entry) => entry !== tag);
      return { ...item, tags: next.length ? next : undefined };
    });
    void idbSaveAllReadLater(this.readLater);
  }

  updateReaderSettings(patch: Partial<ReaderSettings>): void {
    this.settings = { ...this.settings, reader: { ...this.settings.reader, ...patch } };
    void storageSet('settings', this.settings);
  }

  /* -------------------------------------------------------------- Continuity */

  private currentData(): EverywhereData {
    return {
      settings: cloneJson(this.settings),
      ...(this.smartMemory ? { smartMemory: cloneJson(this.smartMemory) } : {}),
      quickLinkGroups: cloneJson(this.quickLinkGroups),
      quickLinks: cloneJson(this.quickLinks),
      notes: cloneJson(this.notes),
      captures: cloneJson(this.captures),
      sessions: cloneJson(this.sessions),
      readLater: cloneJson(this.readLater),
      rssFeeds: cloneJson(this.rssFeeds),
      countdowns: cloneJson(this.countdowns)
    };
  }

  exportJson(now = Date.now()): string {
    return JSON.stringify(buildEverywhereExport(this.currentData(), now), null, 2);
  }

  previewImport(rawJson: string, sourceName = 'backup'): boolean {
    const result = parseEverywhereImport(rawJson);
    if (!result.ok) {
      this.pendingImport = null;
      this.lastImportSummary = '';
      this.importError = result.error;
      return false;
    }
    this.importError = '';
    this.pendingImport = { data: result.data, counts: result.counts, sourceName };
    return true;
  }

  cancelImport(): void {
    this.pendingImport = null;
  }

  async confirmImport(): Promise<boolean> {
    const pending = this.pendingImport;
    if (!pending) return false;
    const data = pending.data;
    this.settings = data.settings;
    this.smartMemory = data.smartMemory;
    this.quickLinkGroups = data.quickLinkGroups;
    this.quickLinks = data.quickLinks;
    this.notes = data.notes;
    this.captures = data.captures;
    this.sessions = data.sessions;
    this.readLater = data.readLater;
    this.rssFeeds = data.rssFeeds;
    this.countdowns = data.countdowns;

    if (!data.smartMemory) {
      try {
        localStorage.removeItem('cove:smartMemory');
      } catch {
        // Storage unavailable; nothing to clear.
      }
    }

    await Promise.all([
      storageSet('settings', this.settings),
      ...(data.smartMemory ? [storageSet('smartMemory', data.smartMemory)] : []),
      storageSet('quickLinkGroups', this.quickLinkGroups),
      storageSet('quickLinks', this.quickLinks),
      storageSet('notes', this.notes),
      storageSet('captures', this.captures),
      storageSet('sessions', this.sessions),
      storageSet('rssFeeds', this.rssFeeds),
      storageSet('countdowns', this.countdowns),
      idbSaveAllReadLater(this.readLater)
    ]);

    this.pendingImport = null;
    this.applyTheme();
    const summary = `Imported ${pending.counts.readLater} read-later items, ${pending.counts.notes} notes, ${pending.counts.captures} captures, and ${pending.counts.sessions} tab sessions.`;
    this.lastImportSummary = summary;
    this.showToast(summary);
    return true;
  }

  async clearAll(): Promise<void> {
    await storageClearAll();
    const empty = createEmptyEverywhereData();
    this.settings = empty.settings;
    this.smartMemory = undefined;
    this.quickLinkGroups = [];
    this.quickLinks = [];
    this.notes = [];
    this.captures = [];
    this.sessions = [];
    this.readLater = [];
    this.rssFeeds = [];
    this.countdowns = [];
    this.pendingImport = null;
    this.importError = '';
    this.lastImportSummary = '';
    this.captureError = '';
    this.applyTheme();
    this.showToast('Erased local Everywhere data.');
  }
}

export const everywhere = new EverywhereStore();
