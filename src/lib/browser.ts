import { extractDomain, estimateTabRamMb, parseTabUnreadCount } from '../background/triage-core';
import { isExtensionContext, storageGet, storageSet } from './storage';
import {
  buildSessionRestorePlan,
  matchRestoredTabIds,
  normalizeTabGroupColor,
  planDomainGroups,
  tabGroupColorFor
} from './workspace';
import type { BrowserTabItem, TabSession } from './types';

/**
 * Generates a crisp local SVG letter monogram icon as terminal offline fallback.
 */
export function getLocalMonogramDataUri(title: string, domain: string): string {
  const letter = (title?.trim()?.[0] || domain?.[0] || 'C').toUpperCase();
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hues = [182, 198, 162, 215, 245, 38, 145];
  const hue = hues[Math.abs(hash) % hues.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="9" fill="hsl(${hue}, 26%, 26%)"/><text x="18" y="23.5" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="16" font-weight="600" fill="hsl(${hue}, 48%, 82%)">${letter.replace(/[<>&"]/g, '')}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveSiteIcon(url: string, title: string, customIcon?: string): string {
  if (customIcon) return customIcon;
  const domain = extractDomain(url);
  if (isExtensionContext() && chrome?.runtime?.getURL) {
    const iconUrl = new URL(chrome.runtime.getURL('/_favicon/'));
    iconUrl.searchParams.set('pageUrl', url);
    iconUrl.searchParams.set('size', '32');
    return iconUrl.toString();
  }
  return getLocalMonogramDataUri(title, domain);
}

/* ============================================================================
 * Zero-Mock Real Workspace & Cross-Tab Presence Engine
 * - In Chrome / Firefox MV3 Extension: Live `chrome.tabs` & `chrome.windows`
 * - In Standalone Web Mode: Live `BroadcastChannel` presence across open Cove
 *   tabs + real user-launched workspace URLs (zero fake pre-populated tabs).
 * ========================================================================== */

const WORKSPACE_TABS_KEY = 'cove_real_workspace_tabs';

interface LivePeerPresence {
  peerId: number;
  title: string;
  url: string;
  lastSeen: number;
  ramMb: number;
}

const selfPeerId = Math.floor(10000 + Math.random() * 89000);
const livePeers = new Map<number, LivePeerPresence>();
let presenceChannel: BroadcastChannel | null = null;

function readRealTabHeapMb(): number {
  const perfMem = (performance as any)?.memory;
  if (perfMem?.usedJSHeapSize) {
    return Math.max(24, Math.round(perfMem.usedJSHeapSize / (1024 * 1024)));
  }
  return 48;
}

export function initLiveCrossTabPresence(onPeerChange: () => void): void {
  if (isExtensionContext() || typeof BroadcastChannel === 'undefined' || presenceChannel) return;

  try {
    presenceChannel = new BroadcastChannel('cove_live_workspace_v4');
    const announceSelf = () => {
      presenceChannel?.postMessage({
        type: 'HEARTBEAT',
        peerId: selfPeerId,
        title: document.title || 'New Tab — Cove',
        url: window.location.href,
        lastSeen: Date.now(),
        ramMb: readRealTabHeapMb()
      });
    };

    presenceChannel.onmessage = (ev) => {
      const msg = ev.data;
      if (msg?.type === 'HEARTBEAT' && msg.peerId && msg.peerId !== selfPeerId) {
        const isNew = !livePeers.has(msg.peerId);
        livePeers.set(msg.peerId, {
          peerId: msg.peerId,
          title: msg.title,
          url: msg.url,
          lastSeen: msg.lastSeen,
          ramMb: msg.ramMb || 48
        });
        if (isNew) onPeerChange();
      } else if (msg?.type === 'GOODBYE' && msg.peerId) {
        livePeers.delete(msg.peerId);
        onPeerChange();
      } else if (msg?.type === 'WORKSPACE_UPDATED') {
        onPeerChange();
      }
    };

    announceSelf();
    window.setInterval(() => {
      announceSelf();
      // Prune closed peers > 15s
      const cutoff = Date.now() - 15_000;
      for (const [id, p] of livePeers.entries()) {
        if (p.lastSeen < cutoff) livePeers.delete(id);
      }
    }, 5000);

    window.addEventListener('beforeunload', () => {
      presenceChannel?.postMessage({ type: 'GOODBYE', peerId: selfPeerId });
    });
  } catch {
    presenceChannel = null;
  }
}

export function notifyWorkspacePeersUpdated(): void {
  presenceChannel?.postMessage({ type: 'WORKSPACE_UPDATED' });
}

export async function recordLaunchedWorkspaceUrl(rawUrl: string, customTitle?: string): Promise<BrowserTabItem> {
  const url = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const domain = extractDomain(url);
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const id = Date.now() % 1_000_000_000;
  const title = customTitle?.trim() || domain;

  const entry: BrowserTabItem = {
    id,
    windowId: 1,
    title,
    url,
    domain,
    active: false,
    pinned: false,
    audible: false,
    muted: false,
    discarded: false,
    lastAccessed: Date.now(),
    estimatedRamMb: estimateTabRamMb(domain, false, false, id),
    unreadCount: parseTabUnreadCount(title, domain),
    inCurrentWindow: true,
    source: 'launched'
  };

  await storageSet(WORKSPACE_TABS_KEY, [entry, ...saved].slice(0, 80));
  notifyWorkspacePeersUpdated();
  return entry;
}

export async function updateLaunchedTabTitle(id: number, realTitle: string): Promise<void> {
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const next = saved.map((t) =>
    t.id === id
      ? {
          ...t,
          title: realTitle,
          unreadCount: parseTabUnreadCount(realTitle, t.domain)
        }
      : t
  );
  await storageSet(WORKSPACE_TABS_KEY, next);
  notifyWorkspacePeersUpdated();
}

interface BrowserGroupInfo {
  id: number;
  title: string;
  color: string;
}

async function readBrowserTabGroups(): Promise<BrowserGroupInfo[]> {
  if (!chrome?.tabGroups?.query) return [];
  try {
    const groups = await chrome.tabGroups.query({});
    return groups.map((group) => ({
      id: group.id,
      title: group.title || '',
      color: group.color || 'grey'
    }));
  } catch {
    return [];
  }
}

async function readCurrentWindowId(): Promise<number | undefined> {
  if (!chrome?.windows?.getCurrent) return undefined;
  try {
    const win = await chrome.windows.getCurrent();
    return typeof win.id === 'number' ? win.id : undefined;
  } catch {
    return undefined;
  }
}

export async function queryBrowserTabs(): Promise<BrowserTabItem[]> {
  if (isExtensionContext() && chrome?.tabs?.query) {
    const [rawTabs, activeMap, rawGroups, currentWindowId] = await Promise.all([
      chrome.tabs.query({}),
      storageGet<Record<string, number>>('tab_last_active', {}),
      readBrowserTabGroups(),
      readCurrentWindowId()
    ]);
    const groupById = new Map<number, BrowserGroupInfo>();
    for (const group of rawGroups) groupById.set(group.id, group);
    const now = Date.now();
    return rawTabs
      .filter((t) => t.id !== undefined && !t.url?.startsWith('chrome-extension://'))
      .map((t) => {
        const url = t.url || t.pendingUrl || 'chrome://newtab';
        const domain = extractDomain(url);
        const id = t.id!;
        const lastAccessed =
          (t as any).lastAccessed ||
          activeMap[String(id)] ||
          (t.active ? now : now - 45 * 60_000);
        const audible = Boolean(t.audible);
        const muted = Boolean(t.mutedInfo?.muted);
        const discarded = Boolean(t.discarded);
        const title = t.title || domain;
        const groupId =
          typeof t.groupId === 'number' && t.groupId >= 0 ? t.groupId : undefined;
        const group = groupId !== undefined ? groupById.get(groupId) : undefined;
        return {
          id,
          windowId: t.windowId,
          title,
          url,
          domain,
          favIconUrl: t.favIconUrl,
          active: Boolean(t.active),
          pinned: Boolean(t.pinned),
          audible,
          muted,
          discarded,
          lastAccessed,
          estimatedRamMb: estimateTabRamMb(domain, audible, discarded, id),
          unreadCount: parseTabUnreadCount(title, domain),
          groupId,
          groupTitle: group?.title.trim() || undefined,
          groupColor: group ? normalizeTabGroupColor(group.color) : undefined,
          inCurrentWindow: currentWindowId === undefined ? true : t.windowId === currentWindowId,
          source: 'extension' as const
        };
      });
  }

  // Standalone Web Mode: Real Launched Workspace Items + Live Open Cove Peers (zero fake mocks)
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const peerItems: BrowserTabItem[] = [...livePeers.values()].map((p) => ({
    id: p.peerId,
    windowId: 1,
    title: p.title,
    url: p.url,
    domain: extractDomain(p.url) || 'localhost',
    active: false,
    pinned: false,
    audible: false,
    muted: false,
    discarded: false,
    lastAccessed: p.lastSeen,
    estimatedRamMb: p.ramMb,
    unreadCount: 0,
    inCurrentWindow: true,
    source: 'live-tab'
  }));

  return [...peerItems, ...saved];
}

export async function focusBrowserTab(tab: BrowserTabItem): Promise<string> {
  if (isExtensionContext() && chrome?.tabs?.update) {
    await chrome.tabs.update(tab.id, { active: true });
    if (chrome.windows?.update) {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return `Switched to "${tab.title}"`;
  }
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const updated = saved.map((t) =>
    t.id === tab.id ? { ...t, active: true, discarded: false, lastAccessed: Date.now() } : { ...t, active: false }
  );
  await storageSet(WORKSPACE_TABS_KEY, updated);
  notifyWorkspacePeersUpdated();
  window.open(tab.url, '_blank', 'noopener,noreferrer');
  return `Opened "${tab.title}"`;
}

export async function closeBrowserTabs(tabIds: number[]): Promise<number> {
  if (!tabIds.length) return 0;
  if (isExtensionContext() && chrome?.tabs?.remove) {
    await chrome.tabs.remove(tabIds);
    return tabIds.length;
  }
  const idSet = new Set(tabIds);
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const remaining = saved.filter((t) => !idSet.has(t.id));
  await storageSet(WORKSPACE_TABS_KEY, remaining);
  notifyWorkspacePeersUpdated();
  return saved.length - remaining.length;
}

export async function suspendBrowserTabs(tabIds: number[]): Promise<{ count: number; savedMb: number }> {
  if (!tabIds.length) return { count: 0, savedMb: 0 };
  const current = await queryBrowserTabs();
  const idSet = new Set(tabIds);
  let savedMb = 0;
  for (const t of current) {
    if (idSet.has(t.id) && !t.discarded) {
      savedMb += Math.max(0, t.estimatedRamMb - 12);
    }
  }

  if (isExtensionContext() && chrome?.tabs?.discard) {
    let discardedCount = 0;
    for (const id of tabIds) {
      try {
        await chrome.tabs.discard(id);
        discardedCount++;
      } catch {
        // Active or non-discardable tab
      }
    }
    return { count: discardedCount, savedMb };
  }

  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const updated = saved.map((t) =>
    idSet.has(t.id) ? { ...t, discarded: true, audible: false, estimatedRamMb: 12 } : t
  );
  await storageSet(WORKSPACE_TABS_KEY, updated);
  notifyWorkspacePeersUpdated();
  return { count: tabIds.length, savedMb };
}

export async function setBrowserTabsMuted(tabIds: number[], muted: boolean): Promise<void> {
  if (!tabIds.length) return;
  if (isExtensionContext() && chrome?.tabs?.update) {
    await Promise.all(tabIds.map((id) => chrome.tabs.update(id, { muted })));
    return;
  }
  const idSet = new Set(tabIds);
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const updated = saved.map((t) => (idSet.has(t.id) ? { ...t, muted } : t));
  await storageSet(WORKSPACE_TABS_KEY, updated);
  notifyWorkspacePeersUpdated();
}

export async function groupTabsByDomain(): Promise<number> {
  if (isExtensionContext() && chrome?.tabs?.group) {
    const plans = planDomainGroups(await queryBrowserTabs());
    let groupCount = 0;
    for (const plan of plans) {
      try {
        const options: chrome.tabs.GroupOptions = { tabIds: plan.tabIds };
        options.createProperties = { windowId: plan.windowId };
        const groupId = await chrome.tabs.group(options);
        try {
          await chrome.tabGroups?.update?.(groupId, { title: plan.title, color: plan.color });
        } catch {
          // The group exists; a title/color update is best-effort.
        }
        groupCount += 1;
      } catch {
        // Ignore a window that closed or refused grouping.
      }
    }
    return groupCount;
  }

  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  const plans = planDomainGroups(saved);
  if (!plans.length) return 0;

  const planByTabId = new Map<number, { title: string; color: string }>();
  for (const plan of plans) {
    for (const id of plan.tabIds) planByTabId.set(id, { title: plan.title, color: plan.color });
  }
  const updated = saved.map((tab) => {
    const plan = planByTabId.get(tab.id);
    return plan ? { ...tab, groupTitle: plan.title, groupColor: plan.color } : tab;
  });
  await storageSet(WORKSPACE_TABS_KEY, updated);
  notifyWorkspacePeersUpdated();
  return plans.length;
}

export async function restoreTabSessionInBrowser(session: TabSession): Promise<string> {
  const plan = buildSessionRestorePlan(session);
  if (!plan.urls.length) return 'Session has no valid http(s) tabs.';

  if (isExtensionContext() && chrome?.windows?.create) {
    const created = await chrome.windows.create({ url: plan.urls, focused: true });
    const tabIds = matchRestoredTabIds(plan.urls, created?.tabs || []);
    if (chrome.tabs?.update) {
      for (const index of plan.pinnedIndices) {
        const tabId = tabIds[index];
        if (typeof tabId !== 'number') continue;
        try {
          await chrome.tabs.update(tabId, { pinned: true });
        } catch {
          // Pinning is best-effort; the tab still restored.
        }
      }
    }
    let restoredGroups = 0;
    if (chrome.tabs?.group) {
      for (const group of plan.groups) {
        const groupTabIds = group.indices
          .map((index) => tabIds[index])
          .filter((id): id is number => typeof id === 'number');
        if (!groupTabIds.length) continue;
        try {
          const options: chrome.tabs.GroupOptions = { tabIds: groupTabIds };
          if (typeof created?.id === 'number') {
            options.createProperties = { windowId: created.id };
          }
          const groupId = await chrome.tabs.group(options);
          try {
            await chrome.tabGroups?.update?.(groupId, { title: group.title, color: group.color });
          } catch {
            // The group exists; a title/color update is best-effort.
          }
          restoredGroups += 1;
        } catch {
          // Grouping is best-effort; tabs stay open.
        }
      }
    }
    const groupNote =
      restoredGroups > 0
        ? `, ${restoredGroups} group${restoredGroups === 1 ? '' : 's'}`
        : '';
    return `Restored "${session.name}" (${plan.urls.length} tab${plan.urls.length === 1 ? '' : 's'}${groupNote}) in a new window.`;
  }

  // In standalone web mode, record restored tabs in the real workspace stream.
  const saved = await storageGet<BrowserTabItem[]>(WORKSPACE_TABS_KEY, []);
  let nextId = Date.now() % 1_000_000_000;
  const groupNameByIndex = new Map<number, string>();
  for (const group of plan.groups) {
    for (const index of group.indices) groupNameByIndex.set(index, group.title);
  }
  const pinnedSet = new Set(plan.pinnedIndices);
  const restored: BrowserTabItem[] = plan.urls.map((url, index) => {
    const domain = extractDomain(url);
    const id = nextId++;
    const groupTitle = groupNameByIndex.get(index);
    const item: BrowserTabItem = {
      id,
      windowId: 1,
      title: domain,
      url,
      domain,
      active: false,
      pinned: pinnedSet.has(index),
      audible: false,
      muted: false,
      discarded: false,
      lastAccessed: Date.now(),
      estimatedRamMb: estimateTabRamMb(domain, false, false, id),
      unreadCount: 0,
      inCurrentWindow: true,
      source: 'launched'
    };
    if (groupTitle) {
      item.groupTitle = groupTitle;
      item.groupColor = tabGroupColorFor(groupTitle);
    }
    return item;
  });
  await storageSet(WORKSPACE_TABS_KEY, [...restored, ...saved].slice(0, 80));
  notifyWorkspacePeersUpdated();
  if (plan.urls[0]) {
    window.open(plan.urls[0], '_blank', 'noopener,noreferrer');
  }
  return `Restored "${session.name}" (${restored.length} tab${restored.length === 1 ? '' : 's'}).`;
}

export async function syncFocusBlocker(domains: string[], active: boolean): Promise<void> {
  if (isExtensionContext() && chrome?.runtime?.sendMessage) {
    try {
      await chrome.runtime.sendMessage({
        type: 'SYNC_BLOCKER_RULES',
        domains,
        active
      });
    } catch {
      // SW waking up
    }
  }
}

export async function fetchOptInText(url: string): Promise<string> {
  if (isExtensionContext()) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  }

  try {
    const direct = await fetch(url, { mode: 'cors' });
    if (direct.ok) return await direct.text();
  } catch {
    // Expected CORS block on external sites in standalone web mode
  }

  const proxied = await fetch(`/__cove_proxy?url=${encodeURIComponent(url)}`);
  if (!proxied.ok) throw new Error(`HTTP ${proxied.status}`);
  return await proxied.text();
}
