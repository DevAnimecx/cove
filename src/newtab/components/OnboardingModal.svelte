<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { capturePreviousFocus, trapDialogTab } from '../../lib/dialog';
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  let dialogEl = $state<HTMLDivElement | null>(null);
  let headingEl = $state<HTMLHeadingElement | null>(null);

  interface NetworkToggle {
    id: string;
    label: string;
    detail: string;
    get: () => boolean;
    set: (value: boolean) => void;
  }

  const toggles: NetworkToggle[] = [
    {
      id: 'discover',
      label: 'Cove Discover & RSS headlines',
      detail: 'Fetches headlines and clean article pages from curated public feeds when Discover is on.',
      get: () => cove.settings.discoverOptIn !== false,
      set: (value) => (cove.settings.discoverOptIn = value)
    },
    {
      id: 'weather',
      label: 'Weather forecast',
      detail: 'Asks Open-Meteo for the forecast of the city or coordinates you enter.',
      get: () => cove.settings.weather.enabledOptIn,
      set: (value) => (cove.settings.weather.enabledOptIn = value)
    },
    {
      id: 'metadata',
      label: 'Read Later metadata fetch',
      detail: 'Fetches the article page you saved to extract a clean offline copy.',
      get: () => cove.settings.readLaterFetchMetadataOptIn,
      set: (value) => (cove.settings.readLaterFetchMetadataOptIn = value)
    },
    {
      id: 'suggest',
      label: 'Live search suggestions',
      detail: 'Sends partial search text to DuckDuckGo autocomplete while you type.',
      get: () => cove.settings.liveSearchSuggestions,
      set: (value) => (cove.settings.liveSearchSuggestions = value)
    },
    {
      id: 'favicons',
      label: 'Site favicons',
      detail: 'Requests favicon images from icons.duckduckgo.com for links and tabs.',
      get: () => cove.settings.useFaviconApi,
      set: (value) => (cove.settings.useFaviconApi = value)
    }
  ];

  onMount(() => {
    const restore = capturePreviousFocus();
    void tick().then(() => headingEl?.focus());
    return restore;
  });

  async function finish() {
    await cove.dismissOnboarding();
  }

  function toggle(t: NetworkToggle) {
    t.set(!t.get());
    void cove.saveSettings();
  }

  async function openPrivacy() {
    await cove.dismissOnboarding();
    cove.openSettings('privacy');
  }
</script>

{#if cove.onboardingOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={() => void finish()}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      tabindex="-1"
      onkeydown={(e) => trapDialogTab(e, dialogEl)}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div class="brand-row">
          <span class="brand-mark" aria-hidden="true"><Icon name="droplet" size={18} /></span>
          <div>
            <h2 id="onboarding-title" bind:this={headingEl} tabindex="-1">Welcome to Cove</h2>
            <p>A calm, local-first browser workspace. No account, no analytics, no Cove server.</p>
          </div>
        </div>
        <button type="button" class="close-btn" onclick={() => void finish()} aria-label="Skip welcome tour">
          <Icon name="x" size={16} />
        </button>
      </div>

      <div class="principle-grid">
        <section class="principle">
          <h3>Local by default</h3>
          <p>
            Notes, Quick Capture, Read Later, tab sessions, focus history, settings, and your
            Library are stored in this browser profile only.
          </p>
        </section>
        <section class="principle">
          <h3>You choose the network</h3>
          <p>
            Every remote feature can be switched off below or in Settings → Privacy &amp; Network
            Ledger. Nothing is sent to any AI service unless you configure Cove Mind yourself.
          </p>
        </section>
        <section class="principle">
          <h3>No lock-in</h3>
          <p>
            Export a single JSON backup at any time, or read and write the same data offline in
            the optional Cove Everywhere web companion.
          </p>
        </section>
      </div>

      <section class="network-section" aria-label="Network features">
        <h3>Network features on this device</h3>
        <p class="network-sub">
          Turn off anything you do not need. Cove keeps working offline; feeds, weather, and
          metadata simply stay quiet.
        </p>
        <ul class="toggle-list">
          {#each toggles as t (t.id)}
            <li>
              <div class="toggle-copy">
                <strong>{t.label}</strong>
                <span>{t.detail}</span>
              </div>
              <label class="switch">
                <input
                  type="checkbox"
                  checked={t.get()}
                  onchange={() => toggle(t)}
                  aria-label={`${t.label} network requests`}
                />
                <span class="slider" aria-hidden="true"></span>
              </label>
            </li>
          {/each}
        </ul>
        <p class="mind-note">
          <strong>Cove Mind (AI)</strong> is off by default, ships with no provider or key, and
          only sends a request after you configure an endpoint and press Ask.
        </p>
      </section>

      <div class="modal-foot">
        <button type="button" class="ghost-btn" onclick={() => void openPrivacy()}>
          Review privacy settings
        </button>
        <div class="foot-right">
          <span class="foot-hint">You can reopen this tour from Settings → General</span>
          <button type="button" class="primary-btn" onclick={() => void finish()}>
            Start using Cove
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 140;
    background: var(--backdrop-scrim);
    backdrop-filter: blur(10px);
    display: grid;
    place-items: center;
    padding: 20px;
  }
  .modal-card {
    width: 100%;
    max-width: 760px;
    max-height: 90vh;
    overflow-y: auto;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    padding: 24px 26px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .modal-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .brand-row {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }
  .brand-mark {
    width: 38px;
    height: 38px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    background: var(--accent-soft);
    color: var(--accent-text);
    flex-shrink: 0;
  }
  .modal-head h2 {
    margin: 0;
    font-size: 19px;
    font-weight: 650;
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

  .principle-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .principle {
    padding: 11px 12px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .principle h3 {
    margin: 0 0 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .principle p {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--text-secondary);
  }

  .network-section {
    padding: 12px 14px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .network-section h3 {
    margin: 0 0 2px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .network-sub {
    margin: 0 0 8px;
    font-size: 11.5px;
    color: var(--text-muted);
    line-height: 1.45;
  }
  .toggle-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .toggle-list li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
    border-bottom: 1px solid var(--border-subtle);
  }
  .toggle-list li:last-child {
    border-bottom: 0;
  }
  .toggle-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .toggle-copy strong {
    font-size: 12.5px;
    font-weight: 560;
    color: var(--text-primary);
  }
  .toggle-copy span {
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .switch {
    position: relative;
    width: 34px;
    height: 20px;
    flex-shrink: 0;
    display: inline-block;
  }
  .switch input {
    position: absolute;
    inset: 0;
    opacity: 0;
    margin: 0;
    cursor: pointer;
    z-index: 2;
  }
  .slider {
    position: absolute;
    inset: 0;
    border-radius: 99px;
    background: var(--surface-input);
    border: 1px solid var(--border-strong);
    transition: background var(--dur-fast) var(--ease-calm);
  }
  .slider::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--text-secondary);
    transition: transform var(--dur-fast) var(--ease-calm), background var(--dur-fast) var(--ease-calm);
  }
  .switch input:checked + .slider {
    background: var(--accent);
    border-color: var(--accent);
  }
  .switch input:checked + .slider::after {
    transform: translateX(14px);
    background: var(--accent-ink);
  }
  .switch input:focus-visible + .slider {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .mind-note {
    margin: 10px 0 0;
    font-size: 11.5px;
    color: var(--text-secondary);
    line-height: 1.45;
  }

  .modal-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .foot-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .foot-hint {
    font-size: 11px;
    color: var(--text-muted);
  }
  .ghost-btn {
    padding: 7px 13px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-row);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .ghost-btn:hover {
    color: var(--text-primary);
    background: var(--surface-hover);
  }
  .primary-btn {
    padding: 9px 18px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--accent) 68%, #0b1226);
    color: var(--accent-ink);
    font-size: 12.5px;
    font-weight: 600;
  }
  .primary-btn:hover {
    filter: brightness(1.06);
  }

  @media (max-width: 680px) {
    .principle-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
