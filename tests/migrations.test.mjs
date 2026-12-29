import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSettings } from '../src/lib/defaults.ts';
import {
  BACKUP_SCHEMA_VERSION,
  SETTINGS_SCHEMA_VERSION,
  SMART_MEMORY_SCHEMA_VERSION,
  migrateSmartMemory,
  migrateStoredSettings
} from '../src/lib/migrations.ts';
import { createInitialSmartMemory } from '../src/lib/smart-engine.ts';

test('schema version constants match the current defaults', () => {
  assert.equal(SETTINGS_SCHEMA_VERSION, 11);
  assert.equal(createDefaultSettings().version, SETTINGS_SCHEMA_VERSION);
  assert.equal(SMART_MEMORY_SCHEMA_VERSION, 4);
  assert.equal(createInitialSmartMemory().version, SMART_MEMORY_SCHEMA_VERSION);
  assert.equal(BACKUP_SCHEMA_VERSION, 8);
});

test('missing settings produce current defaults without marking a change', () => {
  const result = migrateStoredSettings(null);
  assert.equal(result.changed, false);
  assert.deepEqual(result.applied, []);
  assert.equal(result.resetReadLater, false);
  assert.equal(result.fromVersion, SETTINGS_SCHEMA_VERSION);
  assert.deepEqual(result.settings, createDefaultSettings());
});

test('version 4-7 settings migrate to midnight cobalt defaults without losing lists or focus history', () => {
  const old = {
    version: 6,
    userName: 'Ari',
    language: 'es',
    theme: 'light',
    preset: 'cedar',
    layoutMode: 'minimal',
    clockStyle: 'serif',
    typography: { fontPair: 'editorial', uiScale: 'compact', cornerStyle: 'soft' },
    background: { type: 'wallpaper', curatedIndex: 5, blur: 12, dim: 80 },
    focus: {
      workMinutes: 50,
      intention: 'Write the first draft',
      soundMix: { rain: 0.7, cafe: 0.2 },
      history: [{ id: 's1', completedAt: 1700000000000, minutes: 50, intention: 'Draft' }]
    },
    searchEngines: [
      {
        id: 'ddg',
        name: 'DuckDuckGo',
        shortLabel: 'DDG',
        urlTemplate: 'https://duckduckgo.com/?q={q}',
        enabled: true
      },
      {
        id: 'custom',
        name: 'Intranet',
        shortLabel: 'INT',
        urlTemplate: 'https://intranet.example/search?q={q}',
        enabled: false
      }
    ],
    widgets: [{ id: 'w-notes', type: 'notes', size: 'M', visible: false, order: 2 }]
  };

  const result = migrateStoredSettings(old);
  assert.equal(result.changed, true);
  assert.equal(result.resetReadLater, false);
  assert.equal(result.fromVersion, 6);
  assert.equal(result.toVersion, SETTINGS_SCHEMA_VERSION);
  assert.ok(result.applied.includes('v8-midnight-cobalt'));
  assert.ok(result.applied.includes('v9-stillwater-rooms'));
  assert.ok(result.applied.includes('v10-studio-worlds'));
  assert.ok(result.applied.includes('minimal-to-ambient'));

  assert.equal(result.settings.version, SETTINGS_SCHEMA_VERSION);
  assert.equal(result.settings.userName, 'Ari');
  assert.equal(result.settings.layoutDensity, 'balanced');
  assert.equal(result.settings.rooms.length, 3);
  assert.equal(result.settings.worlds.length, 5);
  assert.ok(result.settings.rooms.some((room) => room.id === result.settings.activeRoomId));
  assert.equal(result.settings.language, 'es');
  // v8 is the midnight cobalt reset.
  assert.equal(result.settings.theme, 'dark');
  assert.equal(result.settings.preset, 'cobalt');
  assert.equal(result.settings.layoutMode, 'ambient');
  assert.equal(result.settings.background.type, 'cloud');
  assert.equal(result.settings.clockStyle, 'serif');
  assert.deepEqual(result.settings.typography, {
    fontPair: 'editorial',
    uiScale: 'compact',
    cornerStyle: 'soft'
  });
  assert.equal(result.settings.focus.workMinutes, 50);
  assert.equal(result.settings.focus.intention, 'Write the first draft');
  assert.equal(result.settings.focus.soundMix.rain, 0.7);
  assert.equal(result.settings.focus.soundMix.cafe, 0.2);
  assert.equal(result.settings.focus.soundMix.wind, 0);
  assert.equal(result.settings.focus.history.length, 1);

  // Missing engine fields are restored from matching defaults, custom engines survive.
  const ddg = result.settings.searchEngines.find((engine) => engine.id === 'ddg');
  assert.equal(ddg.bang, '!ddg');
  assert.deepEqual(ddg.aliases, ['!duck', '!duckduckgo']);
  assert.equal(ddg.domain, 'duckduckgo.com');
  const custom = result.settings.searchEngines.find((engine) => engine.id === 'custom');
  assert.equal(custom.bang, '!custom');
  assert.equal(custom.domain, 'intranet.example');
  assert.equal(custom.enabled, false);
  assert.equal(result.settings.widgets[0].visible, false);
});

test('version 8 settings keep theme, preset, and background and gain default Rooms and Worlds', () => {
  const base = createDefaultSettings();
  const saved = {
    ...base,
    version: 8,
    userName: 'Mina',
    theme: 'light',
    preset: 'harbor',
    background: { ...base.background, type: 'wallpaper', curatedIndex: 4, blur: 8 },
    focus: { ...base.focus, workMinutes: 9999 }
  };
  delete saved.layoutDensity;
  delete saved.activeRoomId;
  delete saved.rooms;
  delete saved.worlds;

  const result = migrateStoredSettings(saved);
  assert.equal(result.fromVersion, 8);
  assert.equal(result.toVersion, SETTINGS_SCHEMA_VERSION);
  assert.equal(result.changed, true); // workMinutes clamped from 9999 to 180
  assert.deepEqual(result.applied, ['v9-stillwater-rooms', 'v10-studio-worlds', 'v11-reader-mind-focus-review']);
  assert.equal(result.settings.theme, 'light');
  assert.equal(result.settings.preset, 'harbor');
  assert.equal(result.settings.background.type, 'wallpaper');
  assert.equal(result.settings.background.curatedIndex, 4);
  assert.equal(result.settings.background.blur, 8);
  assert.equal(result.settings.focus.workMinutes, 180);
  assert.equal(result.settings.userName, 'Mina');
  assert.equal(result.settings.layoutDensity, 'balanced');
  assert.equal(result.settings.activeRoomId, 'room-plan');
  assert.deepEqual(result.settings.rooms, base.rooms);
  assert.deepEqual(result.settings.worlds, base.worlds);
  assert.deepEqual(result.settings.reader, base.reader);
  assert.deepEqual(result.settings.mind, base.mind);
  assert.equal(result.settings.focus.dismissedSoundKey, '');
  assert.equal(result.settings.focus.soundMix.brown, 0);
});

test('version 9 settings keep Rooms and Layout 2.0 fields and gain starter Worlds', () => {
  const base = createDefaultSettings();
  const current = JSON.parse(JSON.stringify(base));
  current.version = 9;
  delete current.worlds;
  current.layoutDensity = 'compact';
  current.layoutMode = 'stillwater';
  current.widgets[0] = { ...current.widgets[0], colSpan: 4, rowSpan: 2, density: 'airy' };
  current.rooms[1].name = 'Reading Hour';
  current.rooms[1].widgetVisibility = { ...current.rooms[1].widgetVisibility, notes: true };
  current.activeRoomId = current.rooms[1].id;

  const result = migrateStoredSettings(current);
  assert.equal(result.fromVersion, 9);
  assert.equal(result.toVersion, SETTINGS_SCHEMA_VERSION);
  assert.equal(result.changed, true);
  assert.deepEqual(result.applied, ['v10-studio-worlds', 'v11-reader-mind-focus-review']);
  assert.equal(result.settings.version, 11);
  assert.equal(result.settings.layoutDensity, 'compact');
  assert.equal(result.settings.layoutMode, 'stillwater');
  assert.equal(result.settings.widgets[0].colSpan, 4);
  assert.equal(result.settings.widgets[0].rowSpan, 2);
  assert.equal(result.settings.widgets[0].density, 'airy');
  assert.equal(result.settings.activeRoomId, 'room-read');
  assert.equal(result.settings.rooms[1].name, 'Reading Hour');
  assert.equal(result.settings.rooms[1].widgetVisibility.notes, true);
  assert.deepEqual(result.settings.worlds, base.worlds);
});

test('version 10 settings preserve custom Worlds and gain v11 defaults', () => {
  const current = createDefaultSettings();
  current.worlds.push({
    id: 'world-custom',
    name: 'Morning Harbor',
    subtitle: 'Captured locally · Still Horizon',
    builtIn: false,
    preset: 'harbor',
    background: {
      type: 'wallpaper',
      solidColor: '#101a26',
      gradientId: 'pastel-horizon',
      curatedIndex: 7,
      fit: 'cover',
      dim: 0.24,
      blur: 2,
      brightness: 1.04,
      contrast: 1.02,
      vignette: 0.16,
      autoBrightness: true,
      chameleonAccent: true
    }
  });

  const legacy = JSON.parse(JSON.stringify(current));
  legacy.version = 10;
  delete legacy.reader;
  delete legacy.mind;
  delete legacy.focus.dismissedSoundKey;
  legacy.focus.soundMix = { waves: 0, rain: 0.3, cafe: 0, whitenoise: 0, wind: 0 };
  legacy.focus.history = [{ id: 'old', completedAt: 1700000000000, minutes: 25, intention: 'Draft' }];

  const result = migrateStoredSettings(legacy);
  assert.equal(result.fromVersion, 10);
  assert.equal(result.toVersion, 11);
  assert.equal(result.changed, true);
  assert.deepEqual(result.applied, ['v11-reader-mind-focus-review']);
  assert.equal(result.settings.worlds.length, 6);
  assert.deepEqual(result.settings.worlds[5], current.worlds[5]);
  assert.deepEqual(result.settings.reader, current.reader);
  assert.deepEqual(result.settings.mind, current.mind);
  assert.equal(result.settings.focus.dismissedSoundKey, '');
  assert.equal(result.settings.focus.soundMix.rain, 0.3);
  assert.equal(result.settings.focus.soundMix.brown, 0);
  assert.equal(result.settings.focus.history[0].id, 'old');
});

test('version 11 settings preserve reader typography, tags, reflections, and Cove Mind config', () => {
  const base = createDefaultSettings();
  const saved = {
    ...base,
    reader: { fontMode: 'sans', fontScale: 'lg', paperTone: 'paper' },
    mind: { enabled: true, endpoint: 'https://api.example.test/v1/chat/completions', model: 'local-demo' },
    focus: {
      ...base.focus,
      dismissedSoundKey: '2026-03-20:deep_focus',
      history: [
        {
          id: 's1',
          completedAt: 1773999000000,
          minutes: 25,
          intention: 'Read',
          neuralMode: 'deep_focus',
          note: 'Quiet room helped.'
        }
      ]
    }
  };

  const result = migrateStoredSettings(JSON.parse(JSON.stringify(saved)));
  assert.equal(result.changed, false);
  assert.deepEqual(result.applied, []);
  assert.deepEqual(result.settings.reader, saved.reader);
  assert.deepEqual(result.settings.mind, saved.mind);
  assert.equal(result.settings.focus.dismissedSoundKey, saved.focus.dismissedSoundKey);
  assert.equal(result.settings.focus.history[0].note, 'Quiet room helped.');
});

test('settings already at the current schema are not marked changed', () => {
  const current = createDefaultSettings();
  const result = migrateStoredSettings(JSON.parse(JSON.stringify(current)));
  assert.equal(result.changed, false);
  assert.equal(result.fromVersion, 11);
  assert.equal(result.toVersion, 11);
  assert.deepEqual(result.applied, []);
  assert.deepEqual(
    JSON.parse(JSON.stringify(result.settings)),
    JSON.parse(JSON.stringify(current))
  );
});

test('pre-v4 settings preserve only safe identity fields and request read-later reset', () => {
  const result = migrateStoredSettings({
    version: 3,
    userName: 'Old Friend',
    language: 'ja',
    theme: 'light',
    clockStyle: 'segmented',
    background: { type: 'local', localDataUrl: 'data:image/png;base64,AAAA' },
    focus: { workMinutes: 99 }
  });
  assert.equal(result.changed, true);
  assert.equal(result.resetReadLater, true);
  assert.ok(result.applied.includes('legacy-settings-reset-v8'));
  assert.ok(result.applied.includes('v10-studio-worlds'));
  assert.ok(result.applied.includes('v11-reader-mind-focus-review'));
  assert.equal(result.settings.userName, 'Old Friend');
  assert.equal(result.settings.language, 'ja');
  assert.equal(result.settings.clockStyle, 'segmented');
  assert.equal(result.settings.theme, 'dark');
  assert.equal(result.settings.background.type, 'cloud');
  assert.equal(result.settings.background.localDataUrl, undefined);
  assert.equal(result.settings.focus.workMinutes, 25);
  assert.equal(result.settings.worlds.length, 5);
});

test('malformed settings and smart memory reset without throwing', () => {
  const settingsResult = migrateStoredSettings('not-an-object');
  assert.equal(settingsResult.changed, true);
  assert.deepEqual(settingsResult.applied, ['reset-invalid-settings']);
  assert.deepEqual(settingsResult.settings, createDefaultSettings());

  const fixedNow = 1798546650934;
  const memoryResult = migrateSmartMemory({ version: 4, totalSignals: 'many' }, fixedNow);
  assert.equal(memoryResult.changed, true);
  assert.deepEqual(memoryResult.applied, ['reset-invalid-smart-memory']);
  assert.deepEqual(memoryResult.memory, createInitialSmartMemory(fixedNow));
});

test('smart memory upgrades from v2/v3 keep learned signals and add v4 fields', () => {
  const legacy = {
    version: 2,
    totalSignals: 12,
    lastUpdatedAt: 1700000000000,
    hourlyActivity: Array.from({ length: 24 }, (_, i) => i),
    hourlyFocus: [],
    linkClicks: { 'ql-github': 4 },
    transitionMatrix: { 'ql-google': { 'ql-github': 3 } },
    categoryAffinity: { focus: 2 }
  };
  const result = migrateSmartMemory(legacy);
  assert.equal(result.fromVersion, 2);
  assert.equal(result.toVersion, 4);
  assert.ok(result.applied.includes('smart-memory-v2-to-v4'));
  assert.equal(result.changed, true);
  assert.equal(result.memory.version, 4);
  assert.equal(result.memory.totalSignals, 12);
  assert.equal(result.memory.linkClicks['ql-github'], 4);
  assert.deepEqual(result.memory.transitionMatrix, { 'ql-google': { 'ql-github': 3 } });
  assert.deepEqual(result.memory.biTransitionMatrix, {});
  assert.equal(result.memory.categoryAffinity.focus, 2);
  assert.equal(result.memory.categoryAffinity.chain, 1);
  assert.equal(result.memory.hourlyActivity[23], 23);
});

test('smart memory already current is unchanged', () => {
  const current = createInitialSmartMemory();
  const result = migrateSmartMemory(JSON.parse(JSON.stringify(current)));
  assert.equal(result.changed, false);
  assert.deepEqual(result.applied, []);
});
