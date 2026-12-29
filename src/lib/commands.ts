import { findCaptureLink } from './capture';
import { cove } from './state.svelte';
import type { RoomConfig } from './types';
import {
  countSessionGroups,
  snapshotTabsForSession,
  tabGroupColorFor
} from './workspace';
import { worldMatchesLive, worldSceneLabel } from './worlds';

function roomVisibleCount(room: RoomConfig): number {
  if (room.id === cove.settings.activeRoomId) {
    return cove.settings.widgets.filter((widget) => widget.visible).length;
  }
  return cove.settings.widgets.filter((widget) => Boolean(room.widgetVisibility[widget.type]))
    .length;
}

export interface PaletteItem {
  id: string;
  category:
    | 'Smart Engine'
    | 'Command'
    | 'Tab Ops'
    | 'Open Tab'
    | 'Quick Link'
    | 'Session'
    | 'Note'
    | 'Read Later'
    | 'Focus'
    | 'System';
  title: string;
  subtitle?: string;
  shortcut?: string;
  badge?: string;
  icon: string;
  faviconUrl?: string;
  faviconDomain?: string;
  searchText: string;
  run: () => void | Promise<void>;
}

export function buildPaletteIndex(rawQuery: string): PaletteItem[] {
  const q = rawQuery.trim();
  const currentWindowSnapshot = snapshotTabsForSession(cove.openTabs, 'current');
  const allWindowsSnapshot = snapshotTabsForSession(cove.openTabs, 'all');
  const workspaceSummary = cove.workspaceSummary;
  const latestSession = cove.sessions[0];
  const dynamicTop: PaletteItem[] = [];

  const noteMatch = q.match(/^note:\s*(.+)$/i);
  if (noteMatch) {
    const text = noteMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-note',
      category: 'Note',
      title: `Add note: "${text}"`,
      subtitle: 'Appends instantly to your pinned local scratchpad',
      shortcut: '↵',
      icon: 'note',
      searchText: q,
      run: () => cove.quickCaptureNote(text)
    });
  }

  const taskMatch = q.match(/^(?:todo|task|capture):\s*(.+)$/i);
  if (taskMatch) {
    const text = taskMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-capture-task',
      category: 'Command',
      title: `Capture task: "${text}"`,
      subtitle: 'Sends to the local Quick Capture inbox without touching the network',
      shortcut: '↵',
      icon: 'note',
      searchText: q,
      run: () => {
        void cove.addCapture(text, 'task');
      }
    });
  }

  const linkMatch = q.match(/^link:\s*(.+)$/i);
  if (linkMatch) {
    const rawLink = linkMatch[1].trim();
    const found = findCaptureLink(rawLink);
    if (found) {
      dynamicTop.push({
        id: 'dyn-capture-link',
        category: 'Command',
        title: found.label ? `Capture link: "${found.label}"` : `Capture link: ${found.url}`,
        subtitle: 'Sends to the local Quick Capture inbox; move it to Read Later later',
        shortcut: '↵',
        icon: 'globe',
        faviconDomain: found.url,
        searchText: q,
        run: () => {
          void cove.addCapture(rawLink, 'link');
        }
      });
    }
  }

  const weatherMatch = q.match(/^weather:\s*(.+)$/i);
  if (weatherMatch) {
    const city = weatherMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-weather',
      category: 'Command',
      title: `Set weather location to "${city}"`,
      subtitle: 'Fetches real live Open-Meteo 5-day forecast',
      shortcut: '↵',
      icon: 'sun',
      searchText: q,
      run: async () => {
        cove.settings.weather.enabledOptIn = true;
        await cove.setWeatherCityByName(city);
      }
    });
  }

  const sessMatch = q.match(/^(?:new|save)\s+session:\s*(.+)$/i);
  if (sessMatch) {
    const name = sessMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-save-session',
      category: 'Session',
      title: `Save workspace tabs as "${name}"`,
      subtitle: `Snapshots ${currentWindowSnapshot.length} open tab${currentWindowSnapshot.length === 1 ? '' : 's'} from this window without closing them`,
      shortcut: '↵',
      icon: 'layers',
      searchText: q,
      run: () => {
        void cove.saveCurrentSession(name);
      }
    });
  }

  const rlMatch = q.match(/^read\s*later:\s*(.+)$/i);
  if (rlMatch) {
    const targetUrl = rlMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-rl',
      category: 'Read Later',
      title: `Save to Offline Reader: ${targetUrl}`,
      subtitle: 'Extracts clean article text locally into IndexedDB',
      shortcut: '↵',
      icon: 'bookmark',
      faviconDomain: targetUrl,
      searchText: q,
      run: () => cove.addReadLater(targetUrl)
    });
  }

  const navMatch = q.match(/^(?:open|go\s+to)\s+([a-z0-9.-]+\.[a-z]{2,}\S*)$/i);
  if (navMatch) {
    const dest = navMatch[1].trim();
    dynamicTop.push({
      id: 'dyn-go',
      category: 'Command',
      title: `Go to ${dest}`,
      subtitle: 'Navigate directly & record in workspace',
      shortcut: '↵',
      icon: 'external',
      faviconDomain: dest,
      searchText: q,
      run: () => cove.openUrlSafely(dest, true)
    });
  }

  const staticCommands: PaletteItem[] = [
    {
      id: 'cmd-smart-engine',
      category: 'Smart Engine',
      title: 'Open Cove Smart Engine Studio',
      subtitle: `${cove.smartStatus.stageName} · ${cove.smartMemory.totalSignals} real signals · inspect circadian log`,
      shortcut: '⌘J',
      badge: cove.smartStatus.stageName,
      icon: 'sparkle',
      searchText: 'cove smart engine self learning habits rhythm adaptive intelligence',
      run: () => {
        cove.smartModalOpen = true;
      }
    },
    {
      id: 'cmd-sidekick',
      category: 'Command',
      title: 'Open Sidekick',
      subtitle: 'A local snapshot of inbox, focus, reading, notes, and workspace',
      shortcut: 'S',
      badge: 'Local',
      icon: 'sidekick',
      searchText: 'sidekick snapshot overview status inbox focus reading notes tabs workspace',
      run: () => {
        cove.sidekickOpen = true;
      }
    },
    {
      id: 'cmd-quick-capture',
      category: 'Command',
      title: 'Open Quick Capture Inbox',
      subtitle: `${cove.captures.length} captured · tasks, notes & links stay on this device`,
      shortcut: 'C',
      badge: cove.captures.length > 0 ? `${cove.captures.length} inbox` : 'Local',
      icon: 'note',
      searchText: 'quick capture inbox task todo note link clipboard save later',
      run: () => {
        cove.captureModalOpen = true;
      }
    },
    {
      id: 'cmd-library',
      category: 'Read Later',
      title: 'Open Library',
      subtitle: `${cove.readLater.length} queued read${cove.readLater.length === 1 ? '' : 's'} · search, tags, cached articles, export & print`,
      icon: 'book',
      searchText: 'library read later search tags collections export print offline cached articles reader',
      run: () => {
        cove.libraryOpen = true;
      }
    },
    {
      id: 'cmd-focus-review',
      category: 'Focus',
      title: 'Open Focus Review',
      subtitle: 'Last seven days of completed sprints, reflections & editable local history',
      icon: 'clock',
      searchText: 'focus review weekly summary history reflections notes sprint insight',
      run: () => {
        cove.focusReviewOpen = true;
      }
    },
    {
      id: 'cmd-cove-mind',
      category: 'Command',
      title: 'Open Cove Mind (optional AI)',
      subtitle: cove.settings.mind.enabled
        ? `Summarize, checklist or questions with ${cove.settings.mind.model || 'your provider'}`
        : 'Off by default · bring your own provider endpoint',
      icon: 'sparkle',
      searchText: 'cove mind ai assistant summarize checklist questions optional provider openai endpoint model',
      run: () => {
        cove.mindModalOpen = true;
      }
    },
    {
      id: 'cmd-welcome-tour',
      category: 'System',
      title: 'Replay welcome tour & network defaults',
      subtitle: 'Local-first principles and the five opt-out network features',
      icon: 'droplet',
      searchText: 'welcome tour onboarding intro network privacy defaults permissions',
      run: () => {
        void cove.reopenOnboarding();
      }
    },
    {
      id: 'cmd-sound-mixer',
      category: 'Focus',
      title: 'Open Multi-Layer Soundscape Studio',
      subtitle: 'Blend Cove Waves, Rain, Quiet Café, Velvet Noise, Pine Wind & Deep Brown Noise',
      badge: cove.activeSoundLayersCount > 0 ? `${cove.activeSoundLayersCount} active` : 'Audio: local',
      icon: 'waves',
      searchText: 'sound mixer studio rain waves cafe wind ambient audio blend',
      run: () => {
        cove.soundMixerOpen = true;
      }
    },
    {
      id: 'cmd-edit-bento',
      category: 'System',
      title: cove.editGridMode ? 'Finish Editing Bento Grid' : 'Edit Bento Grid & Add/Resize Cards',
      subtitle: 'Layout 2.0 · per-card spans, pinning, density, columns & drag reorder',
      icon: 'grid',
      searchText: 'edit bento grid customize widgets add remove resize spans rows density columns',
      run: () => {
        cove.setLayoutMode('dashboard');
        cove.editGridMode = !cove.editGridMode;
      }
    },
    {
      id: 'cmd-weather-locate',
      category: 'System',
      title: 'Detect My Exact Weather Location',
      subtitle: 'Uses browser geolocation to load live sky & 5-day forecast',
      icon: 'sun',
      searchText: 'weather detect my location gps city forecast sky',
      run: () => {
        cove.settings.weather.enabledOptIn = true;
        cove.useBrowserGeolocation();
      }
    },
    {
      id: 'cmd-smart-shape',
      category: 'Smart Engine',
      title: 'Shape Bento Dashboard to current habits',
      subtitle: `Reorders & sizes cards for ${cove.smartStatus.slotLabel}`,
      icon: 'sparkle',
      searchText: 'shape bento layout smart adapt reorder habits',
      run: () => cove.applySmartBentoShape()
    },
    {
      id: 'cmd-smart-sweep',
      category: 'Tab Ops',
      title: 'Smart Sweep Tabs (dedupe + suspend stale)',
      subtitle: 'One-click hygiene pass across duplicates and idle tabs',
      badge: `${cove.triage.duplicateExtraCount + cove.triage.staleTabs.length} action(s)`,
      icon: 'sparkle',
      searchText: 'smart sweep clean tabs dedupe suspend stale hygiene',
      run: () => cove.smartSweepTabs()
    },
    {
      id: 'cmd-suspend-stale',
      category: 'Tab Ops',
      title: 'Suspend stale tabs',
      subtitle: `Free memory on tabs inactive >${cove.settings.staleHoursThreshold}h`,
      badge: `${cove.triage.staleTabs.length} stale`,
      icon: 'moon',
      searchText: 'close stale tabs suspend stale tabs memory sleep discard',
      run: () => cove.suspendStaleTabs()
    },
    {
      id: 'cmd-dedupe-tabs',
      category: 'Tab Ops',
      title: 'Deduplicate tabs (keep newest, close rest)',
      subtitle: 'Cleans up repeated domains across your workspace',
      badge: `${cove.triage.duplicateExtraCount} dupes`,
      icon: 'copy',
      searchText: 'deduplicate close duplicate tabs same domain keep newest',
      run: () => cove.deduplicateDomainTabs()
    },
    {
      id: 'cmd-mute-audio',
      category: 'Tab Ops',
      title: cove.triage.audioTabs.some((t) => !t.muted) ? 'Mute all audio tabs' : 'Unmute audio tabs',
      subtitle: 'Toggle sound across audible browser tabs',
      badge: `${cove.triage.audioTabs.length} audio`,
      icon: 'volume',
      searchText: 'mute audio tabs sound unmute speaker',
      run: () => cove.toggleAudioMuteAll()
    },
    {
      id: 'cmd-group-domain',
      category: 'Tab Ops',
      title: 'Group open tabs by domain (per window)',
      subtitle: 'Creates colored browser tab groups for multi-tab domains in each window',
      icon: 'grid',
      searchText: 'group tabs by domain cluster organize colored window tab groups',
      run: () => cove.groupOpenTabsByDomain()
    },
    {
      id: 'cmd-save-session',
      category: 'Session',
      title: 'Save current window tabs as session',
      subtitle: `Non-destructive snapshot of ${currentWindowSnapshot.length} tab${currentWindowSnapshot.length === 1 ? '' : 's'} in this window — keeps your tabs open`,
      shortcut: '⌃⇧S',
      icon: 'layers',
      searchText: 'save current tabs new session snapshot bookmark window',
      run: () => {
        void cove.saveCurrentSession();
      }
    },
    ...(workspaceSummary.windowCount > 1
      ? [
          {
            id: 'cmd-save-session-all',
            category: 'Session' as const,
            title: 'Save all windows as session',
            subtitle: `Non-destructive snapshot of ${allWindowsSnapshot.length} tab${allWindowsSnapshot.length === 1 ? '' : 's'} across ${workspaceSummary.windowCount} windows`,
            icon: 'layers',
            searchText: 'save all windows tabs session snapshot every window',
            run: () => {
              void cove.saveCurrentSession(undefined, 'all');
            }
          } satisfies PaletteItem
        ]
      : []),
    ...(latestSession
      ? [
          {
            id: 'cmd-recapture-latest-session',
            category: 'Session' as const,
            title: `Recapture "${latestSession.name}" from this window`,
            subtitle: `Replaces its saved tabs with ${currentWindowSnapshot.length} current window tab${currentWindowSnapshot.length === 1 ? '' : 's'}`,
            icon: 'refresh',
            searchText: `recapture refresh update latest recent session ${latestSession.name} snapshot replace tabs`,
            run: () => {
              void cove.recaptureSession(latestSession.id);
            }
          } satisfies PaletteItem
        ]
      : []),
    {
      id: 'cmd-manage-sessions',
      category: 'Session',
      title: 'Browse & restore saved tab sessions',
      subtitle: `${cove.sessions.length} saved · rename, recapture, restore, delete`,
      icon: 'layers',
      searchText: 'open session restore sessions view snapshots rename recapture delete edit',
      run: () => {
        cove.sessionsModalOpen = true;
      }
    },
    {
      id: 'cmd-toggle-focus',
      category: 'Focus',
      title: cove.focusRunning ? 'Pause Focus Pomodoro' : 'Start Focus Pomodoro',
      subtitle: `${cove.settings.focus.workMinutes}m focus · syncs procedural focus audio`,
      icon: 'target',
      searchText: 'toggle focus mode start pomodoro timer',
      run: () => (cove.focusRunning ? cove.pauseFocus() : cove.startFocus())
    },
    {
      id: 'cmd-neural-deep-work',
      category: 'Focus',
      title: 'Play Focus Sound: Deep Work (16 Hz pulse)',
      subtitle: 'Phase-locked polyphonic focus pad + speech distraction shield',
      shortcut: 'M',
      icon: 'waves',
      searchText: 'focus sound audio deep work focus beta 16hz audio music',
      run: () => cove.setNeuralMode('deep_focus', true)
    },
    {
      id: 'cmd-neural-flow',
      category: 'Focus',
      title: 'Play Focus Sound: Creative Flow (10.5 Hz pulse)',
      subtitle: 'Warm major-9th alpha shimmer for writing, design & exploration',
      icon: 'waves',
      searchText: 'focus sound audio creative flow alpha 10hz audio music',
      run: () => cove.setNeuralMode('creative_flow', true)
    },
    {
      id: 'cmd-neural-read',
      category: 'Focus',
      title: 'Play Focus Sound: Calm Reading (8.5 Hz pulse)',
      subtitle: 'Low-arousal acoustic stillness for deep offline reading',
      icon: 'waves',
      searchText: 'focus sound audio calm reading read study alpha 8hz audio',
      run: () => cove.setNeuralMode('calm_read', true)
    },
    {
      id: 'cmd-neural-unwind',
      category: 'Focus',
      title: 'Play Focus Sound: Recharge & Unwind (5.5 Hz pulse)',
      subtitle: 'Restorative theta decompression between work sprints',
      icon: 'waves',
      searchText: 'focus sound audio unwind relax theta 5hz break rest',
      run: () => cove.setNeuralMode('unwind', true)
    },
    {
      id: 'cmd-sound-studio',
      category: 'Focus',
      title: 'Open Focus Sound Sanctuary',
      subtitle: 'Adjust modulation depth (Subtle/Balanced/Deep), Speech Shield & organic textures',
      icon: 'sliders',
      searchText: 'sound studio sanctuary mixer rain waves cafe noise focus sound',
      run: () => {
        cove.soundMixerOpen = true;
      }
    },
    {
      id: 'cmd-surprise-rl',
      category: 'Read Later',
      title: 'Surprise me — open random article in Offline Reader',
      subtitle: `Picks randomly from ${cove.readLater.length} queued reads`,
      icon: 'sparkle',
      searchText: 'surprise me random read later rediscover reader bookmark',
      run: () => {
        cove.surpriseMeReadLater();
      }
    },
    {
      id: 'cmd-chameleon-toggle',
      category: 'System',
      title: `Toggle Chameleon Wallpaper Accent (${cove.settings.background.chameleonAccent ? 'On' : 'Off'})`,
      subtitle: 'Syncs Cove accent color & brightness contrast to the active wallpaper',
      icon: 'image',
      searchText: 'chameleon wallpaper accent brightness luminance auto adapt',
      run: () => {
        cove.settings.background.chameleonAccent = !cove.settings.background.chameleonAccent;
        cove.saveSettings();
        cove.notify(
          cove.settings.background.chameleonAccent
            ? 'Chameleon wallpaper accent enabled.'
            : 'Using manual preset accent.'
        );
      }
    },
    {
      id: 'cmd-layout-dashboard',
      category: 'System',
      title: 'Switch stage: Bento Dashboard',
      subtitle: 'Frosted glass bento grid with hero clock & weather',
      shortcut: '1',
      icon: 'grid',
      searchText: 'switch layout dashboard grid widgets bento',
      run: () => cove.setLayoutMode('dashboard')
    },
    {
      id: 'cmd-layout-ambient',
      category: 'System',
      title: 'Switch stage: Ambient Home',
      subtitle: 'Sculptural clock & calm search over full-bleed 4K scenery',
      shortcut: '2',
      icon: 'home',
      searchText: 'switch layout minimal ambient home scenic clock',
      run: () => cove.setLayoutMode('ambient')
    },
    {
      id: 'cmd-layout-focus',
      category: 'Focus',
      title: 'Switch stage: Focus Sanctuary',
      subtitle: 'Full-screen Pomodoro & multi-track soundscape stage',
      shortcut: '3',
      icon: 'target',
      searchText: 'switch layout focus stage sanctuary pomodoro',
      run: () => cove.setLayoutMode('focus')
    },
    {
      id: 'cmd-layout-blank',
      category: 'System',
      title: 'Switch stage: Pure 4K Stillness',
      subtitle: 'Uninterrupted scenic canvas (press ⌘K anytime)',
      shortcut: '4',
      icon: 'square',
      searchText: 'switch layout blank empty tab stillness',
      run: () => cove.setLayoutMode('blank')
    },
    {
      id: 'cmd-layout-stillwater',
      category: 'System',
      title: 'Switch stage: Stillwater Home',
      subtitle: 'Calm reduced-chrome clock, search & Rooms rail',
      shortcut: '5',
      icon: 'droplet',
      searchText: 'switch layout stillwater calm home reduced chrome minimal stage',
      run: () => cove.setLayoutMode('stillwater')
    },
    {
      id: 'cmd-settings-rooms',
      category: 'System',
      title: 'Settings: Rooms & Workspace Contexts',
      subtitle: `${cove.settings.rooms.length} local Rooms · active ${cove.activeRoom.name}`,
      icon: 'room',
      searchText: 'settings rooms workspace contexts plan read write switch atmosphere sound quick link groups cards',
      run: () => {
        cove.openSettings('rooms');
      }
    },
    ...cove.settings.rooms.map((room): PaletteItem => {
      const isActive = room.id === cove.settings.activeRoomId;
      return {
        id: `cmd-room-switch-${room.id}`,
        category: 'System',
        title: `${isActive ? 'Active Room' : 'Switch Room'}: ${room.name}`,
        subtitle: isActive
          ? `${roomVisibleCount(room)} cards · press R to cycle Rooms`
          : 'Restores saved cards, Quick Access groups, atmosphere & Focus Sound',
        badge: isActive ? 'Current' : undefined,
        icon: 'room',
        searchText: `room workspace context switch ${room.name} cards atmosphere sound quick links`,
        run: () => {
          void cove.switchRoom(room.id);
        }
      };
    }),
    ...cove.settings.worlds.map((world): PaletteItem => {
      const live = worldMatchesLive(world, cove.settings.background, cove.settings.preset);
      return {
        id: `cmd-world-${world.id}`,
        category: 'System',
        title: `${live ? 'Live World' : 'Apply World'}: ${world.name}`,
        subtitle: `${worldSceneLabel(world)} · ${world.subtitle}`,
        badge: live ? 'Live' : world.builtIn ? 'Starter' : 'Custom',
        icon: 'image',
        searchText: `world studio atelier scene preset apply ${world.name} ${world.subtitle} ${worldSceneLabel(world)}`,
        run: () => {
          void cove.applyWorld(world.id);
        }
      };
    }),
    {
      id: 'cmd-open-studio-gallery',
      category: 'System',
      title: 'Open Studio Gallery (Worlds & 4K Scenes)',
      subtitle: 'Bundled offline scenes, World presets, optics & local uploads',
      icon: 'image',
      searchText: 'studio gallery atelier worlds wallpaper 4k scenes optics luminance local upload',
      run: () => {
        cove.wallpaperPickerOpen = true;
      }
    },
    {
      id: 'cmd-cycle-room',
      category: 'System',
      title: 'Cycle to next Room',
      subtitle:
        cove.settings.rooms.length > 1
          ? `R · ${cove.settings.rooms.length} local Rooms`
          : 'Create more Rooms in Settings → Rooms first',
      shortcut: 'R',
      icon: 'room',
      searchText: 'cycle next room workspace context switch plan read write r',
      run: () => {
        void cove.cycleRoom(1);
      }
    },
    {
      id: 'cmd-cycle-theme',
      category: 'System',
      title: 'Toggle theme (Smoked Dark / Frosted Light / System)',
      subtitle: `Current: ${cove.settings.theme}`,
      icon: 'sun',
      searchText: 'toggle dark mode light theme system appearance',
      run: () => cove.cycleTheme()
    },
    {
      id: 'cmd-cycle-wallpaper',
      category: 'System',
      title: 'Cycle 4K background wallpaper',
      subtitle: 'One-click switch to next local atmospheric scene',
      icon: 'image',
      searchText: 'cycle wallpaper next background scene image',
      run: () => cove.cycleWallpaper()
    },
    {
      id: 'cmd-open-settings',
      category: 'System',
      title: 'Open Full-Page Settings',
      subtitle: 'General, Typography, Atelier & Worlds, Layout, Rooms, Smart Engine, Sound, Search & Backup',
      shortcut: ',',
      icon: 'sliders',
      searchText: 'settings full page customize general typography atelier atmosphere gallery worlds grid widgets layout rooms smart search privacy backup',
      run: () => cove.openSettings('general')
    },
    {
      id: 'cmd-settings-typography',
      category: 'System',
      title: 'Settings: Typography, Font Pairings & Type Scale',
      subtitle: 'Swiss Neo-Grotesque, Editorial Serif, Warm Humanist, Architectural Mono & 4 clock faces',
      icon: 'edit',
      searchText: 'settings typography typology font swiss editorial serif humanist mono scale clock',
      run: () => cove.openSettings('typography')
    },
    {
      id: 'cmd-settings-smart-engine',
      category: 'System',
      title: 'Settings: Smart Engine & Whisper Mode',
      subtitle: `Mode: ${cove.settings.smartEngine.autonomyMode} · Auto Bento, Circadian 4K & 2nd-order workflows`,
      icon: 'sparkle',
      searchText: 'settings smart engine autonomous autopilot whisper invisible markov rhythm',
      run: () => cove.openSettings('smart')
    },
    {
      id: 'cmd-settings-appearance',
      category: 'System',
      title: 'Settings: Atelier & Worlds (Scenes, Optics & Presets)',
      subtitle: 'Worlds, Studio Gallery, luminance calibration, Chameleon accent, blur, dim & uploads',
      icon: 'image',
      searchText: 'settings atelier studio appearance worlds gallery wallpaper atmosphere luminance blur dim dark light theme scene preset',
      run: () => cove.openSettings('appearance')
    },
    {
      id: 'cmd-settings-search',
      category: 'System',
      title: 'Settings: Search Engines & Custom !Bangs',
      subtitle: 'Manage search providers, split search & add custom !bang URLs',
      icon: 'search',
      searchText: 'settings search engines bang custom kagi google duckduckgo',
      run: () => cove.openSettings('search')
    },
    {
      id: 'cmd-settings-privacy',
      category: 'System',
      title: 'Settings: Privacy & Network Ledger',
      subtitle: 'Inspect external network calls & local storage guarantees',
      icon: 'shield',
      searchText: 'settings privacy ledger network switches offline',
      run: () => cove.openSettings('privacy')
    },
    {
      id: 'cmd-export',
      category: 'System',
      title: 'Export all settings & Smart Engine memory (JSON)',
      subtitle: 'Downloads single local backup file',
      icon: 'download',
      searchText: 'export settings backup json download data',
      run: () => cove.exportAllDataJson()
    }
  ];

  const tabItems: PaletteItem[] = cove.openTabs.map((tab) => ({
    id: `tab-${tab.id}`,
    category: 'Open Tab',
    title: tab.title,
    subtitle: `${tab.domain}${tab.audible ? ' · Playing audio' : ''}${tab.discarded ? ' · Suspended' : ''}`,
    badge: tab.unreadCount > 0 ? `${tab.unreadCount} new` : `${tab.estimatedRamMb} MB`,
    icon: 'globe',
    faviconUrl: tab.favIconUrl,
    faviconDomain: tab.url,
    searchText: `${tab.title} ${tab.domain} ${tab.url} open tab`,
    run: () => cove.jumpToTab(tab)
  }));

  const groupNames = new Map(cove.quickLinkGroups.map((g) => [g.id, g.name]));
  // Respect the active Room's Quick Access groups in the command palette too.
  const allowedRoomGroups = new Set(cove.activeRoom?.quickLinkGroupIds ?? []);
  const roomQuickLinks = cove.quickLinks.filter((ql) => allowedRoomGroups.has(ql.groupId));
  const linkItems: PaletteItem[] = roomQuickLinks.map((ql) => ({
    id: `ql-${ql.id}`,
    category: 'Quick Link',
    title: `Open ${ql.title}`,
    subtitle: `${groupNames.get(ql.groupId) || 'Links'} · ${ql.url}`,
    icon: 'external',
    faviconUrl: ql.customIcon,
    faviconDomain: ql.url,
    searchText: `open ${ql.title} ${ql.url} ${groupNames.get(ql.groupId) || ''}`,
    run: () => cove.openQuickLink(ql, true)
  }));

  const sessionItems: PaletteItem[] = cove.sessions.map((s) => {
    const groups = countSessionGroups(s);
    const groupNames = [
      ...new Set(s.tabs.map((tab) => tab.groupName?.trim()).filter(Boolean))
    ].slice(0, 4);
    return {
      id: `sess-${s.id}`,
      category: 'Session',
      title: `Restore session: ${s.name}`,
      subtitle: `${s.tabs.length} tabs${groups > 0 ? ` · ${groups} group${groups === 1 ? '' : 's'}` : ''} · non-destructive`,
      icon: 'layers',
      faviconDomain: s.tabs[0]?.url,
      searchText: `open session ${s.name} restore tabs ${groupNames.join(' ')}`,
      run: () => cove.restoreSession(s.id)
    };
  });

  const rlItems: PaletteItem[] = cove.readLater.map((r) => ({
    id: `rl-${r.id}`,
    category: 'Read Later',
    title: r.title,
    subtitle: `Offline Reader · ${r.domain}${r.readingTimeMin ? ` · ${r.readingTimeMin}m read` : ''}`,
    icon: 'bookmark',
    faviconDomain: r.url,
    searchText: `${r.title} ${r.domain} ${r.note || ''} read later reader`,
    run: () => cove.openArticleInReader(r)
  }));

  const noteItems: PaletteItem[] = cove.notes.map((n) => ({
    id: `note-${n.id}`,
    category: 'Note',
    title: n.title,
    subtitle: n.content.replace(/\s+/g, ' ').slice(0, 72) || 'Blank scratchpad',
    icon: 'note',
    searchText: `show notes ${n.title} ${n.content}`,
    run: () => {
      const w = cove.settings.widgets.find((item) => item.type === 'notes');
      if (w && !w.visible) {
        w.visible = true;
        cove.saveSettings();
      }
      cove.setLayoutMode('dashboard');
      cove.notify(`Showing note: ${n.title}`);
    }
  }));

  const cmdScores = cove.smartMemory.commandScores || {};
  const wrappedCommands = staticCommands.map((cmd, idx) => {
    const origRun = cmd.run;
    const learnedWeight = cove.settings.smartEngine.smartCommandSort ? cmdScores[cmd.id] || 0 : 0;
    return {
      item: {
        ...cmd,
        badge: learnedWeight >= 2.2 && !cmd.badge ? 'Frequent' : cmd.badge,
        run: () => {
          cove.recordSignal({ type: 'command', commandId: cmd.id, title: cmd.title });
          return origRun();
        }
      },
      sortScore: learnedWeight - idx * 0.01
    };
  });

  if (cove.settings.smartEngine.enabled && cove.settings.smartEngine.smartCommandSort) {
    wrappedCommands.sort((a, b) => b.sortScore - a.sortScore);
  }

  return [
    ...dynamicTop,
    ...wrappedCommands.map((w) => w.item),
    ...tabItems,
    ...sessionItems,
    ...linkItems,
    ...rlItems,
    ...noteItems
  ];
}
