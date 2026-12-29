import { extractDomain } from '../background/triage-core.ts';
import { asHttpUrl } from './validation.ts';
import type { BrowserTabItem, TabGroupColor, TabSession, TabSessionItem } from './types.ts';

export type { TabGroupColor } from './types.ts';

/**
 * Pure helpers for the Workspace & Tabs layer: tab-group awareness, window
 * snapshots, session editing and restore planning.
 *
 * Everything here works on plain local data. Nothing fetches, stores, or
 * transmits anything, and every URL that can reach a browser API or saved
 * session is normalized to a credential-free http(s) URL.
 */

export type SessionScope = 'current' | 'all';

export const SESSION_NAME_MAX = 120;
export const SESSION_TAB_LIMIT = 100;
export const SESSION_LIST_LIMIT = 200;
export const SESSION_GROUP_NAME_MAX = 80;
const SESSION_URL_MAX = 2048;
const SESSION_TITLE_MAX = 300;
const SESSION_DOMAIN_MAX = 253;

export const TAB_GROUP_COLORS: readonly TabGroupColor[] = [
  'grey',
  'blue',
  'red',
  'yellow',
  'green',
  'pink',
  'purple',
  'cyan',
  'orange'
];

const TAB_GROUP_HEX: Record<TabGroupColor, string> = {
  grey: '#8a94a6',
  blue: '#3b82f6',
  red: '#ef4444',
  yellow: '#eab308',
  green: '#22c55e',
  pink: '#ec4899',
  purple: '#a855f7',
  cyan: '#06b6d4',
  orange: '#f97316'
};

export function isSessionTabUrl(rawUrl: string): boolean {
  return asHttpUrl(rawUrl, SESSION_URL_MAX) !== null;
}

export function normalizeTabGroupColor(value: unknown): TabGroupColor {
  return typeof value === 'string' && (TAB_GROUP_COLORS as readonly string[]).includes(value)
    ? (value as TabGroupColor)
    : 'grey';
}

/** Deterministic palette color for a domain or session group name. */
export function tabGroupColorFor(name: string): TabGroupColor {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TAB_GROUP_COLORS[hash % TAB_GROUP_COLORS.length];
}

export function tabGroupColorHex(color: unknown): string {
  return TAB_GROUP_HEX[normalizeTabGroupColor(color)];
}

function normalizeGroupName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value.replace(/\s+/g, ' ').trim().slice(0, SESSION_GROUP_NAME_MAX);
  return clean || undefined;
}

/**
 * Group label carried into a saved session. Named groups keep their title;
 * an unnamed real browser group falls back to a colour label so the grouping
 * still survives snapshot and restore.
 */
export function sessionGroupNameForTab(tab: BrowserTabItem): string | undefined {
  const named = normalizeGroupName(tab.groupTitle);
  if (named) return named;
  if (typeof tab.groupId === 'number' && tab.groupId >= 0) {
    return `${normalizeTabGroupColor(tab.groupColor)} group`;
  }
  return undefined;
}

export function normalizeSessionName(raw: string): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, SESSION_NAME_MAX) : '';
}

export function sessionDefaultName(
  activeContext: 'work' | 'personal',
  date: Date = new Date()
): string {
  const stamp = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return normalizeSessionName(`${activeContext === 'work' ? 'Work' : 'Personal'} · ${stamp}`);
}

/**
 * Validates pasted session lines into http(s) links. Bare hosts get https://,
 * non-http schemes and credentials are refused, duplicates collapse, and the
 * result is capped at the session tab limit.
 */
export function parseSessionUrls(rawLines: string, limit = SESSION_TAB_LIMIT): TabSessionItem[] {
  const out: TabSessionItem[] = [];
  const seen = new Set<string>();
  const max = Math.max(0, Math.min(SESSION_TAB_LIMIT, Math.trunc(limit)));
  if (!rawLines || max === 0) return out;

  for (const rawLine of rawLines.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    let candidate: string;
    if (/^https?:\/\//i.test(line)) {
      candidate = line;
    } else if (
      /^[a-z][a-z0-9+.-]*:\/\//i.test(line) ||
      /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(line)
    ) {
      // Refuse other schemes (javascript:, data:, ftp://, mailto:) outright.
      continue;
    } else {
      candidate = `https://${line}`;
    }

    const url = asHttpUrl(candidate, SESSION_URL_MAX);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const domain = extractDomain(url).slice(0, SESSION_DOMAIN_MAX) || 'web';
    out.push({ url, title: domain, domain });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Builds a session's tab list from live browser tabs. Only http(s) tabs are
 * kept, URLs are deduplicated, group names and pins are carried over, and the
 * snapshot stays within the documented session limits.
 */
export function snapshotTabsForSession(
  tabs: BrowserTabItem[],
  scope: SessionScope = 'current'
): TabSessionItem[] {
  const out: TabSessionItem[] = [];
  const seen = new Set<string>();

  for (const tab of tabs) {
    if (scope === 'current' && tab.inCurrentWindow === false) continue;
    const url = asHttpUrl(tab.url, SESSION_URL_MAX);
    if (!url || seen.has(url)) continue;
    const domain = (tab.domain || extractDomain(url)).trim().slice(0, SESSION_DOMAIN_MAX) || 'web';
    const title = (tab.title || domain).trim().slice(0, SESSION_TITLE_MAX) || domain;
    const item: TabSessionItem = { url, title, domain };
    const groupName = sessionGroupNameForTab(tab);
    if (groupName) item.groupName = groupName;
    if (tab.pinned) item.pinned = true;
    seen.add(url);
    out.push(item);
    if (out.length >= SESSION_TAB_LIMIT) break;
  }
  return out;
}

export interface SessionRestoreGroup {
  title: string;
  color: TabGroupColor;
  indices: number[];
}

export interface SessionRestorePlan {
  urls: string[];
  pinnedIndices: number[];
  groups: SessionRestoreGroup[];
}

/**
 * Plans a non-destructive restore in a fresh window: URL order, pinned tab
 * indices, and grouped tab clusters (case-insensitive group names with a
 * deterministic color).
 */
export function buildSessionRestorePlan(session: TabSession): SessionRestorePlan {
  const urls: string[] = [];
  const pinnedIndices: number[] = [];
  const seen = new Set<string>();
  const groupByKey = new Map<string, SessionRestoreGroup>();

  for (const tab of session.tabs) {
    const url = asHttpUrl(tab.url, SESSION_URL_MAX);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const index = urls.length;
    urls.push(url);
    if (tab.pinned) pinnedIndices.push(index);

    const groupTitle = normalizeGroupName(tab.groupName);
    if (groupTitle) {
      const key = groupTitle.toLowerCase();
      let group = groupByKey.get(key);
      if (!group) {
        group = { title: groupTitle, color: tabGroupColorFor(groupTitle), indices: [] };
        groupByKey.set(key, group);
      }
      group.indices.push(index);
    }
  }

  return {
    urls,
    pinnedIndices,
    groups: [...groupByKey.values()].filter((group) => group.indices.length > 0)
  };
}

/** Number of distinct named tab groups represented in a saved session. */
export function countSessionGroups(session: TabSession): number {
  const names = new Set<string>();
  for (const tab of session.tabs) {
    const name = normalizeGroupName(tab.groupName);
    if (name) names.add(name.toLowerCase());
  }
  return names.size;
}

export interface RestoredTabLike {
  id?: number;
  url?: string;
  pendingUrl?: string;
}

/**
 * Maps planned URLs to tab IDs returned by `chrome.windows.create`, matching
 * by normalized URL in order with a positional fallback for internal pages.
 */
export function matchRestoredTabIds(
  urls: string[],
  tabs: RestoredTabLike[]
): (number | undefined)[] {
  const byUrl = new Map<string, number[]>();
  const ordered: number[] = [];
  for (const tab of tabs) {
    if (typeof tab.id !== 'number') continue;
    ordered.push(tab.id);
    const key = asHttpUrl(tab.url || tab.pendingUrl || '', SESSION_URL_MAX);
    if (!key) continue;
    const queue = byUrl.get(key) || [];
    queue.push(tab.id);
    byUrl.set(key, queue);
  }
  return urls.map((url, index) => {
    const queue = byUrl.get(url);
    if (queue?.length) return queue.shift();
    return ordered[index];
  });
}

export interface DomainGroupPlan {
  windowId: number;
  domain: string;
  title: string;
  color: TabGroupColor;
  tabIds: number[];
}

/**
 * Plans colored tab groups per window for domains that have at least two
 * ungrouped, non-pinned http(s) tabs. Existing groups are left untouched.
 */
export function planDomainGroups(tabs: BrowserTabItem[]): DomainGroupPlan[] {
  const buckets = new Map<string, { windowId: number; domain: string; tabIds: number[] }>();

  for (const tab of tabs) {
    if (tab.pinned || tab.discarded) continue;
    if (tab.groupTitle || (typeof tab.groupId === 'number' && tab.groupId >= 0)) continue;
    if (!tab.domain || tab.domain === 'newtab' || tab.domain === 'local') continue;
    if (!isSessionTabUrl(tab.url)) continue;
    const key = `${tab.windowId}|${tab.domain}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.tabIds.push(tab.id);
    else buckets.set(key, { windowId: tab.windowId, domain: tab.domain, tabIds: [tab.id] });
  }

  return [...buckets.values()]
    .filter((bucket) => bucket.tabIds.length >= 2)
    .sort(
      (a, b) =>
        b.tabIds.length - a.tabIds.length ||
        a.domain.localeCompare(b.domain) ||
        a.windowId - b.windowId
    )
    .map((bucket) => ({
      windowId: bucket.windowId,
      domain: bucket.domain,
      title: bucket.domain.replace(/^www\./, '').split('.')[0] || bucket.domain,
      color: tabGroupColorFor(bucket.domain),
      tabIds: bucket.tabIds
    }));
}

export interface WorkspaceGroupSummary {
  key: string;
  windowId: number;
  title: string;
  color: TabGroupColor;
  count: number;
}

export interface WorkspaceSummary {
  totalTabs: number;
  httpTabs: number;
  windowCount: number;
  groupCount: number;
  groups: WorkspaceGroupSummary[];
  pinnedCount: number;
  audioCount: number;
  suspendedCount: number;
}

/** Summarizes real tabs by window and browser tab group for Workspace UI. */
export function summarizeWorkspace(tabs: BrowserTabItem[]): WorkspaceSummary {
  const windows = new Set<number>();
  const groups = new Map<string, WorkspaceGroupSummary>();
  let httpTabs = 0;
  let pinnedCount = 0;
  let audioCount = 0;
  let suspendedCount = 0;

  for (const tab of tabs) {
    windows.add(tab.windowId);
    if (tab.pinned) pinnedCount += 1;
    if (tab.audible || tab.muted) audioCount += 1;
    if (tab.discarded) suspendedCount += 1;
    if (isSessionTabUrl(tab.url)) httpTabs += 1;

    const named = normalizeGroupName(tab.groupTitle);
    const hasRealGroupId = typeof tab.groupId === 'number' && tab.groupId >= 0;
    let title = named;
    if (!title && hasRealGroupId) title = `${normalizeTabGroupColor(tab.groupColor)} group`;
    if (!title) continue;

    const color: TabGroupColor = tab.groupColor
      ? normalizeTabGroupColor(tab.groupColor)
      : named
        ? tabGroupColorFor(named)
        : 'grey';
    const key = `${tab.windowId}:${hasRealGroupId ? `g${tab.groupId}` : `n${title.toLowerCase()}`}`;
    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groups.set(key, {
        key,
        windowId: tab.windowId,
        title,
        color,
        count: 1
      });
    }
  }

  const sortedGroups = [...groups.values()].sort(
    (a, b) =>
      b.count - a.count ||
      a.title.localeCompare(b.title) ||
      a.windowId - b.windowId
  );

  return {
    totalTabs: tabs.length,
    httpTabs,
    windowCount: windows.size,
    groupCount: sortedGroups.length,
    groups: sortedGroups,
    pinnedCount,
    audioCount,
    suspendedCount
  };
}

export function renameSessionInList(
  sessions: TabSession[],
  id: string,
  rawName: string
): TabSession[] {
  const name = normalizeSessionName(rawName);
  if (!name || !sessions.some((session) => session.id === id)) return sessions;
  return sessions.map((session) => (session.id === id ? { ...session, name } : session));
}

export interface RecaptureResult {
  sessions: TabSession[];
  count: number;
  updated: boolean;
}

export function recaptureSessionInList(
  sessions: TabSession[],
  id: string,
  tabs: BrowserTabItem[],
  scope: SessionScope = 'current',
  nowMs = Date.now()
): RecaptureResult {
  const items = snapshotTabsForSession(tabs, scope);
  if (!items.length || !sessions.some((session) => session.id === id)) {
    return { sessions, count: items.length, updated: false };
  }
  return {
    sessions: sessions.map((session) =>
      session.id === id ? { ...session, tabs: items, updatedAt: nowMs } : session
    ),
    count: items.length,
    updated: true
  };
}

export function deleteSessionFromList(sessions: TabSession[], id: string): TabSession[] {
  return sessions.filter((session) => session.id !== id);
}
