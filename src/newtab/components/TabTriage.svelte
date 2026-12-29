<script lang="ts">
  import { formatTimeAgo } from '../../lib/rss-parser';
  import { cove } from '../../lib/state.svelte';
  import type { BrowserTabItem } from '../../lib/types';
  import {
    planDomainGroups,
    tabGroupColorFor,
    tabGroupColorHex
  } from '../../lib/workspace';
  import BrandIcon from './BrandIcon.svelte';
  import Icon from './Icon.svelte';

  type CleanFilter = 'all' | 'dupes' | 'stale' | 'updates' | 'audio';
  let filter = $state<CleanFilter>('all');
  let quickUrl = $state('');

  const tr = $derived(cove.triage);
  const ws = $derived(cove.workspaceSummary);

  const activeTabs = $derived(cove.openTabs.filter((t) => !t.discarded));
  const totalRamMb = $derived(activeTabs.reduce((acc, t) => acc + t.estimatedRamMb, 0));
  const sweepableCount = $derived(tr.duplicateExtraCount + tr.staleTabs.length);
  const domainPlans = $derived(planDomainGroups(activeTabs));

  const emptyLabel = $derived(
    filter === 'dupes'
      ? 'duplicate'
      : filter === 'updates'
        ? 'update'
        : filter === 'audio'
          ? 'audio'
          : filter === 'stale'
            ? 'stale'
            : 'open'
  );

  const workspaceFoot = $derived.by(() => {
    const parts: string[] = [];
    if (ws.windowCount > 1) parts.push(`${ws.windowCount} windows`);
    if (ws.groupCount > 0) parts.push(`${ws.groupCount} group${ws.groupCount === 1 ? '' : 's'}`);
    return parts.length ? ` · ${parts.join(' · ')}` : '';
  });

  function isLivePeer(tab: BrowserTabItem): boolean {
    return tab.source === 'live-tab' || tab.source === 'cove-peer';
  }

  function tabGroupHex(tab: BrowserTabItem): string {
    return tabGroupColorHex(
      tab.groupColor || (tab.groupTitle ? tabGroupColorFor(tab.groupTitle) : 'grey')
    );
  }

  const visibleTabs = $derived.by<BrowserTabItem[]>(() => {
    if (filter === 'dupes') {
      return tr.duplicateGroups.flatMap((g) => g.tabs);
    }
    if (filter === 'stale') return tr.staleTabs;
    if (filter === 'audio') return tr.audioTabs;
    if (filter === 'updates') return tr.updateTabs;
    return activeTabs;
  });

  const newestDupeIds = $derived(
    new Set(tr.duplicateGroups.map((g) => g.tabs[0]?.id).filter(Boolean))
  );

  function handleQuickOpen(e: SubmitEvent) {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    cove.openUrlSafely(quickUrl.trim(), true);
    quickUrl = '';
  }
</script>

<div class="clean-tabs-widget">
  <div class="ct-toolbar">
    <div class="ct-filters" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={filter === 'all'}
        class="ct-tab"
        class:active={filter === 'all'}
        onclick={() => (filter = 'all')}
      >
        <span>Open</span>
        <span class="ct-num">{activeTabs.length}</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={filter === 'dupes'}
        class="ct-tab"
        class:active={filter === 'dupes'}
        onclick={() => (filter = 'dupes')}
      >
        {#if tr.duplicateExtraCount > 0}<i class="dot warn"></i>{/if}
        <span>Duplicates</span>
        {#if tr.duplicateExtraCount > 0}<span class="ct-num">{tr.duplicateExtraCount}</span>{/if}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={filter === 'stale'}
        class="ct-tab"
        class:active={filter === 'stale'}
        onclick={() => (filter = 'stale')}
      >
        {#if tr.staleTabs.length > 0}<i class="dot"></i>{/if}
        <span>Stale</span>
        {#if tr.staleTabs.length > 0}<span class="ct-num">{tr.staleTabs.length}</span>{/if}
      </button>

      {#if tr.updateTabs.length > 0}
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'updates'}
          class="ct-tab"
          class:active={filter === 'updates'}
          onclick={() => (filter = 'updates')}
        >
          <i class="dot warn"></i>
          <span>Updates</span>
          <span class="ct-num">{tr.updateTabs.length}</span>
        </button>
      {/if}

      {#if cove.isExtension || tr.audioTabs.length > 0}
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'audio'}
          class="ct-tab"
          class:active={filter === 'audio'}
          onclick={() => (filter = 'audio')}
        >
          {#if tr.audioTabs.length > 0}<i class="dot accent"></i>{/if}
          <span>Audio</span>
        </button>
      {/if}
    </div>

    <div class="ct-cta">
      {#if filter === 'dupes' && tr.duplicateExtraCount > 0}
        <button type="button" class="clean-pill accent" onclick={() => cove.deduplicateDomainTabs()}>
          Keep newest ({tr.duplicateExtraCount})
        </button>
      {:else if filter === 'stale' && tr.staleTabs.length > 0}
        <button type="button" class="clean-pill accent" onclick={() => cove.suspendStaleTabs()}>
          Rest all ({tr.staleTabs.length})
        </button>
      {:else if filter === 'updates' && tr.updateTabs.length > 0}
        <button
          type="button"
          class="clean-pill accent"
          onclick={() => cove.openTabsWithUpdates()}
          title="Focus the first tab with unread updates"
        >
          Open first ({tr.updateTabs.length})
        </button>
      {:else if sweepableCount > 0}
        <button
          type="button"
          class="clean-pill accent"
          onclick={() => cove.smartSweepTabs()}
          title="One-click: close duplicate tabs and suspend stale background tabs"
        >
          <Icon name="sparkle" size={11} />
          <span>Smart Sweep ({sweepableCount})</span>
        </button>
      {:else if activeTabs.length > 0}
        <button
          type="button"
          class="clean-pill"
          onclick={() => cove.saveCurrentSession()}
          title="Save open tabs as session without closing them"
        >
          Snapshot
        </button>
      {/if}
    </div>
  </div>

  {#if ws.groupCount > 0 || ws.windowCount > 1}
    <div class="ct-workspace" role="group" aria-label="Workspace windows and tab groups">
      <span class="ct-ws-summary">
        {ws.windowCount} window{ws.windowCount === 1 ? '' : 's'} · {ws.groupCount} group{ws.groupCount === 1 ? '' : 's'}
      </span>
      <span class="ct-group-chips">
        {#each ws.groups.slice(0, 4) as grp (grp.key)}
          <span class="ct-group-chip" title={`${grp.count} tabs in ${grp.title}`}>
            <i class="grp-dot" style={`--tg:${tabGroupColorHex(grp.color)}`}></i>
            <span class="grp-name">{grp.title}</span>
            <span class="grp-count">{grp.count}</span>
          </span>
        {/each}
        {#if ws.groups.length > 4}
          <span class="ct-group-more">+{ws.groups.length - 4}</span>
        {/if}
      </span>
    </div>
  {/if}

  <div class="ct-list">
    {#if cove.openTabs.length === 0}
      <div class="ct-live-empty">
        <p class="empty-headline">
          {cove.isExtension
            ? 'No other browser tabs open in this window.'
            : 'Zero fake tabs — tracks real links you launch & live Cove tabs.'}
        </p>
        <form class="quick-open-bar" onsubmit={handleQuickOpen}>
          <input
            type="text"
            bind:value={quickUrl}
            placeholder="Launch URL in workspace (e.g. news.ycombinator.com)…"
          />
          <button type="submit" class="clean-pill accent">Open ↗</button>
        </form>
      </div>
    {:else if visibleTabs.length === 0}
      <div class="ct-empty">
        <span>All clear — zero {emptyLabel} tabs right now.</span>
      </div>
    {:else}
      {#each visibleTabs.slice(0, 6) as tab (tab.id)}
        <div class="capsule-row">
          <button type="button" class="row-main" onclick={() => cove.jumpToTab(tab)}>
            <span class="row-icon">
              <BrandIcon
                url={tab.url}
                title={tab.title}
                explicitIcon={tab.favIconUrl}
                size={18}
                radius={4}
              />
            </span>

            <span class="row-title">{tab.title}</span>

            <span class="row-meta">
              {#if tab.groupTitle || (typeof tab.groupId === 'number' && tab.groupId >= 0)}
                <span class="micro-tag group" title={`Tab group: ${tab.groupTitle || 'unnamed'}`}>
                  <i class="grp-dot" style={`--tg:${tabGroupHex(tab)}`}></i>
                  <span class="grp-name">{tab.groupTitle || 'Group'}</span>
                </span>
              {/if}
              {#if filter === 'dupes' && newestDupeIds.has(tab.id)}
                <span class="micro-tag ok">newest</span>
              {:else if isLivePeer(tab)}
                <span class="micro-tag accent">live peer</span>
              {:else if tab.audible && !tab.muted}
                <span class="micro-tag accent">audio</span>
              {:else if tab.unreadCount > 0}
                <span class="micro-tag accent">{tab.unreadCount} new</span>
              {:else}
                <span class="row-domain">{tab.domain}</span>
                <span class="row-age">{formatTimeAgo(tab.lastAccessed).replace(' ago', '')}</span>
              {/if}
            </span>
          </button>

          {#if !isLivePeer(tab)}
            <button
              type="button"
              class="row-action"
              onclick={() => cove.closeSingleTab(tab.id)}
              aria-label="Remove from workspace"
              title="Close / remove"
            >
              <Icon name="x" size={13} />
            </button>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  <div class="ct-foot">
    <span class="foot-stat">
      {#if cove.isExtension}
        {tr.totalTabs} browser tabs{workspaceFoot} · ~{(totalRamMb / 1024).toFixed(1)} GB · {tr.computedInMs}ms worker
      {:else}
        {tr.totalTabs} live workspace {tr.totalTabs === 1 ? 'item' : 'items'}{workspaceFoot} · {tr.computedInMs}ms worker
      {/if}
    </span>
    <div class="foot-links">
      {#if domainPlans.length > 0}
        <button
          type="button"
          onclick={() => cove.groupOpenTabsByDomain()}
          title="Create colored tab groups for domains with 2+ tabs in each window"
        >
          Group {domainPlans.length} domain{domainPlans.length === 1 ? '' : 's'}
        </button>
        <span>·</span>
      {/if}
      {#if activeTabs.length > 0}
        <button type="button" onclick={() => cove.saveCurrentSession()}>+ Save session</button>
        <span>·</span>
      {/if}
      <button type="button" onclick={() => (cove.sessionsModalOpen = true)}>
        Sessions ({cove.sessions.length})
      </button>
    </div>
  </div>
</div>

<style>
  .clean-tabs-widget {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 100%;
  }

  .ct-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .ct-filters {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-wrap: wrap;
  }

  .ct-workspace {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    padding: 5px 8px;
    border-radius: 12px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    font-size: 10.5px;
    color: var(--text-muted);
  }
  .ct-ws-summary {
    font-family: var(--font-mono);
    white-space: nowrap;
  }
  .ct-group-chips {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }
  .ct-group-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px;
    border-radius: var(--r-pill);
    background: var(--surface-subtle);
    color: var(--text-secondary);
  }
  .grp-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tg, var(--text-muted));
    flex-shrink: 0;
  }
  .grp-name {
    max-width: 84px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .grp-count {
    font-family: var(--font-mono);
    opacity: 0.75;
  }
  .ct-group-more {
    font-family: var(--font-mono);
    color: var(--text-muted);
  }

  .ct-tab {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    border-radius: var(--r-pill);
    font-size: 12px;
    color: var(--text-muted);
    transition: all var(--dur-fast) var(--ease-calm);
  }
  .ct-tab:hover {
    color: var(--text-primary);
  }
  .ct-tab.active {
    background: var(--surface-row);
    color: var(--text-primary);
    font-weight: 500;
  }

  .ct-num {
    font-family: var(--font-mono);
    font-size: 10.5px;
    opacity: 0.72;
  }

  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--text-muted);
  }
  .dot.warn { background: var(--status-warn); }
  .dot.accent { background: var(--accent); }

  .clean-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    font-weight: 500;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    color: var(--text-secondary);
    transition: all var(--dur-fast) var(--ease-calm);
    white-space: nowrap;
  }
  .clean-pill:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .clean-pill.accent {
    background: var(--accent-soft);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
    color: var(--accent-text);
  }

  .ct-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }

  .ct-live-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 10px;
    padding: 14px;
    border-radius: 14px;
    background: var(--surface-row);
    border: 1px dashed var(--border-subtle);
  }
  .empty-headline {
    margin: 0;
    font-size: 12px;
    color: var(--text-secondary);
    line-height: 1.45;
  }
  .quick-open-bar {
    display: flex;
    gap: 6px;
  }
  .quick-open-bar input {
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border-radius: 999px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 12px;
  }

  .ct-empty {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 22px 12px;
    font-size: 12.5px;
    color: var(--text-muted);
  }

  .capsule-row {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 42px;
    padding: 0 8px 0 6px;
    border-radius: var(--r-row);
    background: var(--surface-row);
    border: 1px solid transparent;
    transition:
      background var(--dur-fast) var(--ease-calm),
      border-color var(--dur-fast) var(--ease-calm);
  }
  .capsule-row:hover {
    background: var(--surface-hover);
    border-color: var(--border-subtle);
  }

  .row-main {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
    padding: 0 2px;
  }

  .row-icon {
    width: 28px;
    height: 28px;
    border-radius: 9px;
    background: var(--surface-icon);
    border: 1px solid var(--border-subtle);
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }

  .row-title {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .row-meta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    font-size: 11.5px;
    color: var(--text-muted);
  }

  .row-domain {
    max-width: 115px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-age {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--text-muted);
  }

  .micro-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10.5px;
    font-weight: 550;
    padding: 2px 7px;
    border-radius: var(--r-pill);
    background: var(--surface-subtle);
  }
  .micro-tag.ok {
    color: var(--status-ok);
    background: var(--status-ok-soft);
  }
  .micro-tag.accent {
    color: var(--accent-text);
    background: var(--accent-soft);
  }
  .micro-tag.group {
    color: var(--text-secondary);
    background: var(--surface-subtle);
    gap: 4px;
    max-width: 96px;
  }
  .micro-tag.group .grp-dot {
    width: 6px;
    height: 6px;
  }
  .micro-tag.group .grp-name {
    max-width: 70px;
  }

  .row-action {
    width: 24px;
    height: 24px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    opacity: 0;
    transition: opacity var(--dur-fast) var(--ease-calm), background var(--dur-fast) var(--ease-calm);
  }
  .capsule-row:hover .row-action,
  .row-action:focus-visible {
    opacity: 1;
  }
  .row-action:hover {
    background: var(--status-danger-soft);
    color: var(--status-danger);
  }

  .ct-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px 8px;
    flex-wrap: wrap;
    padding-top: 4px;
    font-size: 11.5px;
    color: var(--text-muted);
  }
  .foot-stat {
    font-family: var(--font-mono);
    font-size: 10.5px;
  }
  .foot-links {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .foot-links button {
    font-size: 11.5px;
    color: var(--text-secondary);
    padding: 0;
  }
  .foot-links button:hover {
    color: var(--accent-text);
  }

  @media (max-width: 600px) {
    .row-domain {
      display: none;
    }
  }
</style>
