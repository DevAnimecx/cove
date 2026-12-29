<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { trapDialogTab, capturePreviousFocus } from '../../lib/dialog';
  import { focusDateKey, summarizeFocusWeek } from '../../lib/focus-review';
  import { cove } from '../../lib/state.svelte';
  import type { FocusSessionRecord } from '../../lib/types';
  import Icon from './Icon.svelte';

  let dialogEl = $state<HTMLDivElement | null>(null);
  let headingEl = $state<HTMLHeadingElement | null>(null);
  let draftNotes = $state<Record<string, string>>({});
  let draftIntentions = $state<Record<string, string>>({});
  let pendingDeleteId = $state<string | null>(null);

  const summary = $derived(summarizeFocusWeek(cove.settings.focus.history || [], cove.now));
  const maxMinutes = $derived(Math.max(25, ...summary.byDay.map((day) => day.minutes)));
  const todayKey = $derived(focusDateKey(cove.now));

  onMount(() => {
    const restore = capturePreviousFocus();
    void tick().then(() => headingEl?.focus());
    return restore;
  });

  function close() {
    cove.focusReviewOpen = false;
  }

  function noteValue(session: FocusSessionRecord): string {
    return draftNotes[session.id] ?? session.note ?? '';
  }

  function intentionValue(session: FocusSessionRecord): string {
    return draftIntentions[session.id] ?? session.intention;
  }

  function saveNote(session: FocusSessionRecord) {
    const value = noteValue(session);
    cove.updateFocusSession(session.id, { note: value });
    delete draftNotes[session.id];
    cove.notify('Saved reflection to local Focus history.');
  }

  function saveIntention(session: FocusSessionRecord) {
    const value = intentionValue(session);
    cove.updateFocusSession(session.id, { intention: value });
    delete draftIntentions[session.id];
  }

  function dayShort(dateKey: string): string {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(undefined, { weekday: 'short' });
  }

  function dayNumber(dateKey: string): string {
    return dateKey.slice(8);
  }

  function fmtWhen(ts: number): string {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function startSprintFrom(session: FocusSessionRecord) {
    cove.settings.focus.intention = session.intention;
    close();
    cove.setLayoutMode('focus');
    cove.startFocus(session.minutes);
  }
</script>

{#if cove.focusReviewOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-review-title"
      tabindex="-1"
      onkeydown={(e) => trapDialogTab(e, dialogEl)}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="focus-review-title" bind:this={headingEl} tabindex="-1">Focus Review</h2>
          <p>
            Your last seven days of completed sprints, computed on this device from your local
            history. Reflections stay in this browser and travel only in your own backups.
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Focus Review">
          <Icon name="x" size={16} />
        </button>
      </div>

      <section class="week-stats" aria-label="Last seven days summary">
        <div class="stat">
          <strong>{summary.sessionCount}</strong>
          <span>sessions</span>
        </div>
        <div class="stat">
          <strong>{summary.totalMinutes}<small>m</small></strong>
          <span>focused</span>
        </div>
        <div class="stat">
          <strong>{summary.activeDays}<small>/7</small></strong>
          <span>active days</span>
        </div>
        <div class="stat">
          <strong>{summary.averageMinutes}<small>m</small></strong>
          <span>avg session</span>
        </div>
      </section>

      <section class="week-bars" aria-label="Minutes by day">
        {#each summary.byDay as day (day.date)}
          <div class="bar-col" class:today={day.date === todayKey}>
            <span class="bar-value">{day.minutes > 0 ? `${day.minutes}m` : '—'}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                style={`height: ${day.minutes > 0 ? Math.max(6, Math.round((day.minutes / maxMinutes) * 100)) : 0}%`}
              ></div>
            </div>
            <span class="bar-label">{dayShort(day.date)} {dayNumber(day.date)}</span>
          </div>
        {/each}
      </section>

      {#if summary.sessionCount === 0}
        <p class="empty-note">
          No completed focus sessions in this window yet. Finish a sprint and it will appear here
          with room for a short reflection.
        </p>
      {:else}
        {#if summary.topIntentions.length > 0}
          <section class="intentions" aria-label="Top intentions">
            <h3>Where your attention went</h3>
            <ul>
              {#each summary.topIntentions as item (item.label)}
                <li>
                  <span class="intent-label">{item.label}</span>
                  <span class="intent-meta">{item.count}× · {item.minutes}m</span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}

        <section class="history" aria-label="Completed sessions">
          <h3>Completed sessions</h3>
          <div class="history-list">
            {#each summary.sessions as session (session.id)}
              <article class="session-card">
                <div class="session-top">
                  <div class="session-when">
                    <strong>{session.minutes} min</strong>
                    <span>{fmtWhen(session.completedAt)}</span>
                    {#if session.neuralMode && session.neuralMode !== 'off'}
                      <span class="mode-pill">{session.neuralMode.replace('_', ' ')}</span>
                    {/if}
                  </div>
                  <div class="session-actions">
                    <button
                      type="button"
                      class="mini-btn"
                      onclick={() => startSprintFrom(session)}
                      title="Start another sprint with this intention"
                    >
                      Repeat
                    </button>
                    {#if pendingDeleteId === session.id}
                      <button
                        type="button"
                        class="mini-btn danger"
                        onclick={() => {
                          cove.deleteFocusSession(session.id);
                          pendingDeleteId = null;
                        }}
                      >
                        Confirm delete
                      </button>
                      <button type="button" class="mini-btn" onclick={() => (pendingDeleteId = null)}>
                        Cancel
                      </button>
                    {:else}
                      <button
                        type="button"
                        class="mini-btn danger"
                        onclick={() => (pendingDeleteId = session.id)}
                        aria-label={`Delete focus session from ${fmtWhen(session.completedAt)}`}
                      >
                        Delete
                      </button>
                    {/if}
                  </div>
                </div>

                <label class="field">
                  <span>Intention</span>
                  <input
                    type="text"
                    value={intentionValue(session)}
                    maxlength="200"
                    oninput={(e) => (draftIntentions[session.id] = e.currentTarget.value)}
                    onchange={() => saveIntention(session)}
                    onblur={() => {
                      if (draftIntentions[session.id] !== undefined) saveIntention(session);
                    }}
                  />
                </label>

                <label class="field">
                  <span>Reflection (optional)</span>
                  <textarea
                    rows="2"
                    maxlength="1000"
                    placeholder="What helped? What would you change next time?"
                    value={noteValue(session)}
                    oninput={(e) => (draftNotes[session.id] = e.currentTarget.value)}
                    onblur={() => {
                      if (draftNotes[session.id] !== undefined) saveNote(session);
                    }}
                  ></textarea>
                </label>
                {#if (draftNotes[session.id] ?? session.note ?? '') !== (session.note ?? '')}
                  <div class="note-actions">
                    <button type="button" class="mini-btn primary" onclick={() => saveNote(session)}>
                      Save reflection
                    </button>
                  </div>
                {/if}
              </article>
            {/each}
          </div>
        </section>
      {/if}

      <div class="modal-foot">
        <span>History keeps your latest 40 sessions locally</span>
        <button type="button" class="foot-link" onclick={() => (cove.focusReviewOpen = false)}>
          Done
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 130;
    background: var(--backdrop-scrim);
    backdrop-filter: blur(8px);
    display: grid;
    place-items: center;
    padding: 20px;
  }

  .modal-card {
    width: 100%;
    max-width: 720px;
    max-height: 86vh;
    overflow-y: auto;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .modal-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .modal-head h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    outline: none;
  }
  .modal-head p {
    margin: 3px 0 0;
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.45;
  }
  .close-btn {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .close-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .week-stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .stat {
    padding: 10px 12px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .stat strong {
    font-size: 20px;
    font-weight: 650;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
  .stat strong small {
    font-size: 11px;
    font-weight: 500;
    color: var(--text-muted);
    margin-left: 1px;
  }
  .stat span {
    font-size: 11px;
    color: var(--text-muted);
  }

  .week-bars {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    padding: 10px 12px 8px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .bar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
  }
  .bar-value {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
  }
  .bar-col.today .bar-value {
    color: var(--accent-text);
  }
  .bar-track {
    width: 100%;
    max-width: 26px;
    height: 64px;
    display: flex;
    align-items: flex-end;
    border-radius: 6px;
    background: var(--surface-input);
    overflow: hidden;
  }
  .bar-fill {
    width: 100%;
    border-radius: 6px 6px 0 0;
    background: linear-gradient(180deg, var(--accent), color-mix(in oklch, var(--accent) 55%, #0b1226));
  }
  .bar-label {
    font-size: 10.5px;
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .empty-note {
    margin: 0;
    padding: 14px;
    border-radius: var(--r-md);
    border: 1px dashed var(--border-strong);
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.5;
  }

  h3 {
    margin: 0 0 7px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .intentions ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .intentions li {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 10px;
    border-radius: var(--r-sm);
    background: var(--surface-row);
    font-size: 12.5px;
  }
  .intent-label {
    color: var(--text-primary);
  }
  .intent-meta {
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 11px;
    white-space: nowrap;
  }

  .history-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .session-card {
    padding: 11px 12px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .session-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .session-when {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--text-secondary);
    flex-wrap: wrap;
  }
  .session-when strong {
    color: var(--text-primary);
    font-size: 13px;
  }
  .mode-pill {
    font-family: var(--font-mono);
    font-size: 9.5px;
    padding: 2px 7px;
    border-radius: var(--r-pill);
    background: var(--accent-soft);
    color: var(--accent-text);
    text-transform: capitalize;
  }
  .session-actions {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
  }
  .mini-btn {
    padding: 4px 9px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 11px;
    color: var(--text-secondary);
  }
  .mini-btn:hover {
    color: var(--text-primary);
    background: var(--surface-hover);
  }
  .mini-btn.primary {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
  }
  .mini-btn.danger {
    color: var(--status-danger, #ff8b8b);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11px;
    color: var(--text-muted);
  }
  .field input,
  .field textarea {
    width: 100%;
    padding: 6px 9px;
    border-radius: var(--r-sm);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    color: var(--text-primary);
    font-size: 12.5px;
    font-family: inherit;
    resize: vertical;
  }
  .field input:focus,
  .field textarea:focus {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .note-actions {
    display: flex;
    justify-content: flex-end;
  }

  .modal-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: 11px;
    color: var(--text-muted);
    border-top: 1px solid var(--border-subtle);
    padding-top: 10px;
  }
  .foot-link {
    font-size: 12px;
    font-weight: 550;
    color: var(--accent-text);
    padding: 4px 10px;
    border-radius: var(--r-pill);
  }
  .foot-link:hover {
    background: var(--surface-hover);
  }

  @media (max-width: 620px) {
    .week-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
