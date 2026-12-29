import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSettings, DEFAULT_WORLDS } from '../src/lib/defaults.ts';
import {
  asFiniteNumber,
  asHexColor,
  asHttpUrl,
  asImageUrl,
  sanitizeCaptures,
  sanitizeCountdowns,
  sanitizeImportedSettings,
  sanitizeNotes,
  sanitizeQuickLinkGroups,
  sanitizeQuickLinks,
  sanitizeReadLater,
  sanitizeRooms,
  sanitizeRssFeeds,
  sanitizeSessions,
  sanitizeWorlds
} from '../src/lib/validation.ts';

test('asHttpUrl accepts only credential-free http(s) URLs', () => {
  assert.equal(asHttpUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(asHttpUrl('http://example.com'), 'http://example.com/');
  assert.equal(asHttpUrl('javascript:alert(1)'), null);
  assert.equal(asHttpUrl('data:text/html,hi'), null);
  assert.equal(asHttpUrl('file:///etc/passwd'), null);
  assert.equal(asHttpUrl('https://user:pass@example.com'), null);
  assert.equal(asHttpUrl('not a url'), null);
  assert.equal(asHttpUrl('   '), null);
});

test('asImageUrl allows bounded image data URLs and https images only', () => {
  assert.match(asImageUrl('https://example.com/cover.jpg'), /^https:\/\//);
  assert.match(asImageUrl('data:image/png;base64,iVBORw0KGgo='), /^data:image\/png/);
  assert.equal(asImageUrl('data:text/html;base64,PGgxPmhpPC9oMT4='), undefined);
  assert.equal(asImageUrl('javascript:alert(1)'), undefined);
  assert.equal(asImageUrl('x'.repeat(600_000)), undefined);
});

test('asHexColor accepts only six-digit hex colours', () => {
  assert.equal(asHexColor('#101820', '#000000'), '#101820');
  assert.equal(asHexColor('  #ABCDEF ', '#000000'), '#abcdef');
  assert.equal(asHexColor('#abc', '#000000'), '#000000');
  assert.equal(asHexColor('red', '#000000'), '#000000');
  assert.equal(asHexColor('url(javascript:alert(1))', '#000000'), '#000000');
  assert.equal(asHexColor(123, '#123456'), '#123456');
});

test('asFiniteNumber clamps, rounds, and rejects non-finite values', () => {
  assert.equal(asFiniteNumber(42, 0, 0, 100), 42);
  assert.equal(asFiniteNumber(999, 0, 0, 100), 100);
  assert.equal(asFiniteNumber(-10, 0, 0, 100), 0);
  assert.equal(asFiniteNumber(4.6, 0, 0, 10, true), 5);
  assert.equal(asFiniteNumber(Number.NaN, 7, 0, 10), 7);
  assert.equal(asFiniteNumber('9', 7, 0, 10), 7);
});

test('sanitizes quick links, groups, notes, feeds, sessions, read-later, and countdowns', () => {
  const groups = sanitizeQuickLinkGroups([
    { id: 'g1', name: 'Reading', context: 'personal' },
    { id: 'g1', name: 'Duplicate', context: 'work' },
    { id: 'g2', name: '', context: 'work' }
  ]);
  assert.deepEqual(groups, [{ id: 'g1', name: 'Reading', context: 'personal' }]);

  const links = sanitizeQuickLinks([
    { id: 'l1', title: 'Cove', url: 'https://github.com/DevAnimecx/cove', groupId: 'g1' },
    { id: 'l2', title: 'Bad', url: 'javascript:alert(1)', groupId: 'g1' },
    { id: 'l1', title: 'Duplicate', url: 'https://example.com/', groupId: 'g1' }
  ]);
  assert.equal(links.length, 1);
  assert.equal(links[0].url, 'https://github.com/DevAnimecx/cove');

  const notes = sanitizeNotes([{ id: 'n1', title: 'Note', content: 'x'.repeat(200_000), pinned: true }]);
  assert.equal(notes[0].content.length, 100_000);
  assert.equal(notes[0].pinned, true);

  const feeds = sanitizeRssFeeds([
    { id: 'f1', title: 'Feed', url: 'https://example.com/rss.xml' },
    { id: 'f2', title: 'Bad', url: 'data:text/xml,<rss/>' }
  ]);
  assert.equal(feeds.length, 1);

  const sessions = sanitizeSessions([
    {
      id: 's1',
      name: 'Work',
      context: 'work',
      updatedAt: 1_700_000_000_000,
      tabs: Array.from({ length: 150 }, (_, index) => ({
        url: `https://example.com/${index}`,
        title: `Tab ${index}`,
        domain: 'example.com',
        ...(index === 0
          ? { groupName: '  Research   notes  ', pinned: true }
          : index === 1
            ? { groupName: 'g'.repeat(120), pinned: 'yes' }
            : {})
      }))
    },
    {
      id: 's2',
      name: 'Tampered',
      context: 'personal',
      updatedAt: 'yesterday',
      tabs: []
    }
  ]);
  assert.equal(sessions[0].tabs.length, 100);
  assert.equal(sessions[0].updatedAt, 1_700_000_000_000);
  assert.equal(sessions[0].tabs[0].groupName, 'Research notes');
  assert.equal(sessions[0].tabs[0].pinned, true);
  assert.equal(sessions[0].tabs[1].groupName.length, 80);
  assert.equal(sessions[1].updatedAt, undefined);

  const readLater = sanitizeReadLater([
    { id: 'r1', title: 'Article', url: 'https://example.com/a', domain: 'example.com' },
    { id: 'r2', title: 'Bad', url: 'file:///secret', domain: 'local' }
  ]);
  assert.equal(readLater.length, 1);

  const countdowns = sanitizeCountdowns([
    { id: 'c1', label: 'Launch', targetDate: '2026-12-31' },
    { id: 'c2', label: '', targetDate: '2026-12-31' }
  ]);
  assert.equal(countdowns.length, 1);
});

test('sanitizeCaptures validates kinds, link URLs, duplicates, and bounds', () => {
  const captures = sanitizeCaptures([
    { id: 'c1', kind: 'task', text: '  Ship the release  ', done: true, createdAt: 100 },
    { id: 'c2', kind: 'note', text: 'Local note', done: true, url: 'javascript:alert(1)' },
    {
      id: 'c3',
      kind: 'link',
      text: 'Harbor story',
      url: 'https://example.com/story',
      done: true,
      extra: 'ignored'
    },
    { id: 'c4', kind: 'link', text: 'Bad link', url: 'javascript:alert(1)' },
    { id: 'c5', kind: 'unknown-kind', text: 'Defaults to a task' },
    { id: 'c1', kind: 'task', text: 'Duplicate id' },
    { id: 'c6', kind: 'task', text: '   ' },
    'not-an-object'
  ]);

  assert.equal(captures.length, 4);
  assert.deepEqual(captures[0], {
    id: 'c1',
    kind: 'task',
    text: 'Ship the release',
    done: true,
    createdAt: 100
  });
  assert.equal(captures[1].kind, 'note');
  assert.equal(captures[1].done, undefined);
  assert.equal(captures[1].url, undefined);
  assert.equal(captures[2].kind, 'link');
  assert.equal(captures[2].url, 'https://example.com/story');
  assert.equal(captures[2].done, undefined);
  assert.equal('extra' in captures[2], false);
  assert.equal(captures[3].kind, 'task');
  assert.equal(captures[3].text, 'Defaults to a task');

  const bounded = sanitizeCaptures(
    Array.from({ length: 600 }, (_, index) => ({
      id: `cap-${index}`,
      kind: 'task',
      text: 'x'.repeat(3000)
    }))
  );
  assert.equal(bounded.length, 500);
  assert.equal(bounded[0].text.length, 2000);
  assert.deepEqual(sanitizeCaptures(undefined), []);
});

test('sanitizeImportedSettings clamps hostile values and keeps valid ones', () => {
  const base = createDefaultSettings();
  const imported = sanitizeImportedSettings(
    {
      version: 1,
      userName: 'x'.repeat(200),
      theme: 'neon',
      preset: 'not-a-preset',
      layoutMode: 'dashboard',
      language: 'xx',
      gridCols: 999,
      gridRows: -5,
      quickLinkCols: 0,
      quickLinkTileSize: 'XL',
      staleHoursThreshold: 0,
      worldClocks: [{ city: 'Tokyo', timeZone: 'Asia/Tokyo' }],
      background: {
        type: 'solid',
        curatedIndex: 99,
        dim: 200,
        blur: -2,
        brightness: 999,
        contrast: 1,
        solidColor: '#101820'
      },
      timeAware: { workStartHour: 50, workEndHour: 0, workDays: [1, 2, 2, 9] },
      smartEngine: { autonomyMode: 'rogue', whisperMode: false, enabled: 'yes' },
      weather: { latitude: 999, longitude: -999, unit: 'K', city: '' },
      focus: {
        workMinutes: 0,
        ambientVolume: 2,
        neuralMode: 'unknown',
        blockedDomains: ['example.com', 'not a domain', '*.bad.com'],
        history: []
      },
      searchEngines: [{ id: 'bad', name: 'Bad', shortLabel: 'B', bang: '!b', domain: 'x', urlTemplate: 'javascript:alert(1)' }],
      widgets: [{ id: 'w1', type: 'weather', size: 'M', visible: true, order: 9999 }]
    },
    base
  );

  assert.equal(imported.version, base.version);
  assert.equal(imported.userName.length, 80);
  assert.equal(imported.theme, base.theme);
  assert.equal(imported.preset, base.preset);
  assert.equal(imported.language, base.language);
  assert.equal(imported.gridCols, 6);
  assert.equal(imported.gridRows, 1);
  assert.equal(imported.quickLinkCols, 1);
  assert.equal(imported.quickLinkTileSize, base.quickLinkTileSize);
  assert.equal(imported.staleHoursThreshold, 1);
  assert.equal(imported.background.type, 'solid');
  assert.equal(imported.background.curatedIndex, 7);
  assert.equal(imported.background.dim, 0.65);
  assert.equal(imported.background.blur, 0);
  assert.equal(imported.background.brightness, 1.32);
  assert.equal(imported.background.contrast, 1);
  assert.equal(imported.background.solidColor, '#101820');
  assert.equal(imported.timeAware.workStartHour, 23);
  assert.equal(imported.timeAware.workDays.length, 2);
  assert.equal(imported.smartEngine.autonomyMode, base.smartEngine.autonomyMode);
  assert.equal(imported.smartEngine.whisperMode, false);
  assert.equal(imported.smartEngine.enabled, base.smartEngine.enabled);
  assert.equal(imported.weather.latitude, 90);
  assert.equal(imported.weather.longitude, -180);
  assert.equal(imported.weather.unit, base.weather.unit);
  assert.equal(imported.focus.workMinutes, 1);
  assert.equal(imported.focus.ambientVolume, 1);
  assert.equal(imported.focus.neuralMode, base.focus.neuralMode);
  assert.deepEqual(imported.focus.blockedDomains, ['example.com']);
  assert.equal(imported.searchEngines, base.searchEngines);
  assert.equal(imported.widgets[0].order, 1000);
  assert.equal(imported.widgets[0].type, 'weather');
  assert.equal(imported.layoutDensity, base.layoutDensity);
  assert.equal(imported.activeRoomId, base.activeRoomId);
  assert.equal(imported.rooms.length, base.rooms.length);
  assert.equal(imported.worlds.length, base.worlds.length);
  assert.notEqual(imported.worlds, base.worlds);
});

test('sanitizeWorlds restores starters and bounds custom Worlds', () => {
  const base = createDefaultSettings();
  const input = [
    {
      // Starter ids/names are reserved and always restored from the trusted fallback.
      id: 'world-cloud-sanctuary',
      name: 'Hijacked',
      builtIn: true,
      preset: 'cedar',
      background: { type: 'solid', solidColor: '#ff0000' }
    },
    {
      // A custom item may not reuse a starter name.
      id: 'world-fake-starter',
      name: '  still   horizon ',
      builtIn: true,
      preset: 'cobalt',
      background: { type: 'solid', solidColor: '#111111' }
    },
    {
      id: 'world-custom-one',
      name: '  Morning   Harbor  ',
      subtitle: '',
      builtIn: true,
      preset: 'unknown-preset',
      background: {
        type: 'gradient',
        solidColor: 'not-a-hex',
        gradientId: 'g'.repeat(200),
        curatedIndex: 99,
        fit: 'stretch',
        dim: 99,
        blur: -10,
        brightness: 0,
        contrast: 9,
        vignette: 5,
        autoBrightness: 'yes',
        chameleonAccent: true,
        localDataUrl: 'data:image/png;base64,AAAA'
      }
    },
    {
      // Duplicate custom id is dropped.
      id: 'world-custom-one',
      name: 'Second Name',
      preset: 'harbor',
      background: { type: 'solid', solidColor: '#222222' }
    },
    {
      // Duplicate custom name (case-insensitive) is dropped.
      id: 'world-custom-two',
      name: 'morning harbor',
      preset: 'harbor',
      background: { type: 'solid', solidColor: '#333333' }
    },
    {
      id: 'world-custom-three',
      name: 'Twilight Solid',
      builtIn: false,
      preset: 'dusk',
      background: { type: 'solid', solidColor: '#ABCDEF' }
    },
    null,
    'nope'
  ];
  const snapshot = JSON.stringify(input);
  const worlds = sanitizeWorlds(input, base.worlds);

  // Five trusted starters plus two accepted custom Worlds.
  assert.equal(worlds.length, 7);
  assert.deepEqual(worlds.slice(0, 5), DEFAULT_WORLDS);
  assert.equal(worlds[0].name, 'Cloud Sanctuary');
  assert.equal(worlds[0].background.type, 'cloud');

  const one = worlds[5];
  assert.equal(one.id, 'world-custom-one');
  assert.equal(one.name, 'Morning Harbor');
  assert.equal(one.subtitle, 'Captured local scene & optics');
  assert.equal(one.builtIn, false);
  assert.equal(one.preset, 'cobalt');
  assert.equal(one.background.type, 'gradient');
  assert.equal(one.background.solidColor, '#070b16'); // fallback from first starter
  assert.equal(one.background.gradientId.length, 64);
  assert.equal(one.background.curatedIndex, 7);
  assert.equal(one.background.fit, 'cover');
  assert.equal(one.background.dim, 0.65);
  assert.equal(one.background.blur, 0);
  assert.equal(one.background.brightness, 0.68);
  assert.equal(one.background.contrast, 1.22);
  assert.equal(one.background.vignette, 1);
  assert.equal(one.background.autoBrightness, true);
  assert.equal(one.background.chameleonAccent, true);
  assert.equal(one.background.localDataUrl, undefined);

  const three = worlds[6];
  assert.equal(three.id, 'world-custom-three');
  assert.equal(three.name, 'Twilight Solid');
  assert.equal(three.builtIn, false);
  assert.equal(three.preset, 'dusk');
  assert.equal(three.background.solidColor, '#abcdef');

  // Untrusted input is never mutated.
  assert.equal(JSON.stringify(input), snapshot);

  // Invalid or missing arrays fall back to the five starters.
  for (const value of [null, undefined, 'worlds', 42, {}]) {
    assert.deepEqual(sanitizeWorlds(value, base.worlds), DEFAULT_WORLDS);
  }

  // Custom Worlds are capped at MAX_CUSTOM_WORLDS (12).
  const many = Array.from({ length: 20 }, (_, index) => ({
    id: `world-extra-${index}`,
    name: `Extra ${index}`,
    builtIn: index % 2 === 0,
    preset: 'cobalt',
    background: { type: 'solid', solidColor: '#101820' }
  }));
  const capped = sanitizeWorlds(many, base.worlds);
  assert.equal(capped.length, 5 + 12);
  assert.equal(capped[5].id, 'world-extra-0');
  assert.equal(capped[16].id, 'world-extra-11');
  assert.ok(capped.every((world, index) => (index < 5 ? world.builtIn : !world.builtIn)));
});

test('sanitizeImportedSettings round-trips safe custom Worlds and replaces tampered starters', () => {
  const base = createDefaultSettings();
  const imported = sanitizeImportedSettings(
    {
      worlds: [
        {
          ...base.worlds[0],
          name: 'Tampered Starter',
          background: { ...base.worlds[0].background, dim: 0.6 }
        },
        {
          id: 'world-custom',
          name: 'Evening Studio',
          subtitle: 'Captured locally · Kyoto Rain',
          builtIn: false,
          preset: 'cedar',
          background: {
            type: 'wallpaper',
            solidColor: '#111a17',
            gradientId: 'zen-garden',
            curatedIndex: 6,
            fit: 'cover',
            dim: 0.28,
            blur: 3,
            brightness: 0.96,
            contrast: 1.02,
            vignette: 0.26,
            autoBrightness: false,
            chameleonAccent: true,
            localDataUrl: 'data:image/png;base64,AAAA'
          }
        }
      ]
    },
    base
  );

  assert.equal(imported.worlds.length, 6);
  assert.deepEqual(imported.worlds.slice(0, 5), DEFAULT_WORLDS);
  assert.equal(imported.worlds[0].name, 'Cloud Sanctuary');
  assert.equal(imported.worlds[0].background.dim, 0.2);
  const custom = imported.worlds[5];
  assert.equal(custom.id, 'world-custom');
  assert.equal(custom.name, 'Evening Studio');
  assert.equal(custom.builtIn, false);
  assert.equal(custom.preset, 'cedar');
  assert.equal(custom.background.type, 'wallpaper');
  assert.equal(custom.background.curatedIndex, 6);
  assert.equal(custom.background.blur, 3);
  assert.equal(custom.background.autoBrightness, false);
  assert.equal(custom.background.chameleonAccent, true);
  assert.equal(custom.background.localDataUrl, undefined);

  // Re-sanitizing already-clean settings is stable.
  const second = sanitizeImportedSettings(JSON.parse(JSON.stringify(imported)), base);
  assert.deepEqual(second.worlds, imported.worlds);
});

test('sanitizeImportedSettings accepts stillwater, Layout 2.0 spans, and custom Rooms', () => {
  const base = createDefaultSettings();
  const imported = sanitizeImportedSettings(
    {
      layoutMode: 'stillwater',
      layoutDensity: 'airy',
      activeRoomId: 'room-custom',
      widgets: [
        {
          id: 'w-notes',
          type: 'notes',
          size: 'S',
          visible: true,
          order: 0,
          colSpan: 9,
          rowSpan: 0,
          density: 'compact'
        },
        {
          id: 'w-clock',
          type: 'clock',
          size: 'L',
          visible: false,
          order: 1,
          colSpan: 'wide',
          rowSpan: 7,
          density: 'dense'
        }
      ],
      rooms: [
        {
          id: 'room-custom',
          name: '  Deep Work  ',
          widgetVisibility: { notes: true, weather: false, unknown: true },
          quickLinkGroupIds: ['grp-work', 'grp-work', '', 'grp-missing'],
          atmosphere: {
            preset: 'cedar',
            backgroundType: 'solid',
            sceneIndex: 99,
            gradientId: 'ignored-but-safe',
            solidColor: '#112233'
          },
          sound: {
            soundMix: { rain: 2, cafe: -1, waves: 0.4 },
            neuralMode: 'deep_focus'
          }
        }
      ]
    },
    base
  );

  assert.equal(imported.layoutMode, 'stillwater');
  assert.equal(imported.layoutDensity, 'airy');
  assert.equal(imported.activeRoomId, 'room-custom');
  assert.equal(imported.widgets[0].colSpan, 6);
  assert.equal(imported.widgets[0].rowSpan, 1);
  assert.equal(imported.widgets[0].density, 'compact');
  assert.equal(imported.widgets[1].colSpan, undefined);
  assert.equal(imported.widgets[1].rowSpan, 3);
  assert.equal(imported.widgets[1].density, 'balanced');

  assert.equal(imported.rooms.length, 1);
  const room = imported.rooms[0];
  assert.equal(room.name, 'Deep Work');
  assert.equal(room.widgetVisibility.notes, true);
  assert.equal(room.widgetVisibility.weather, false);
  assert.equal(room.widgetVisibility.unknown, undefined);
  assert.ok(room.widgetVisibility.quicklinks !== undefined);
  assert.deepEqual(room.quickLinkGroupIds, ['grp-work', 'grp-missing']);
  assert.equal(room.atmosphere.preset, 'cedar');
  assert.equal(room.atmosphere.backgroundType, 'solid');
  assert.equal(room.atmosphere.sceneIndex, 7);
  assert.equal(room.atmosphere.solidColor, '#112233');
  assert.equal(room.sound.soundMix.rain, 1);
  assert.equal(room.sound.soundMix.cafe, 0);
  assert.equal(room.sound.soundMix.waves, 0.4);
  assert.equal(room.sound.neuralMode, 'deep_focus');
});

test('sanitizeRooms drops hostile or duplicate rooms and falls back to starter rooms', () => {
  const base = createDefaultSettings();
  const rooms = sanitizeRooms(
    [
      { id: 'r1', name: 'One' },
      { id: 'r1', name: 'Duplicate' },
      { id: '', name: 'No id' },
      { id: 'r2', name: '' },
      { id: 'r3', name: 'Three', quickLinkGroupIds: 'nope' },
      { __proto__: { polluted: true }, id: 'r4', name: 'Four' }
    ],
    base.rooms
  );
  assert.deepEqual(rooms.map((room) => room.id), ['r1', 'r3', 'r4']);
  assert.equal(rooms[0].name, 'One');
  assert.equal(rooms[0].atmosphere.preset, base.rooms[0].atmosphere.preset);
  assert.equal({}.polluted, undefined);

  assert.equal(sanitizeRooms('not-an-array', base.rooms).length, 3);
  assert.equal(sanitizeRooms([], base.rooms).length, 3);
});

test('invalid activeRoomId falls back to the first sanitized room', () => {
  const base = createDefaultSettings();
  const imported = sanitizeImportedSettings(
    {
      activeRoomId: 'room-does-not-exist',
      rooms: [{ id: 'room-only', name: 'Only' }]
    },
    base
  );
  assert.equal(imported.rooms.length, 1);
  assert.equal(imported.activeRoomId, 'room-only');
});

test('sanitizeImportedSettings never mutates the base settings or global prototypes', () => {
  const base = createDefaultSettings();
  const snapshot = JSON.stringify(base);
  sanitizeImportedSettings(JSON.parse('{"__proto__":{"polluted":true},"theme":"light"}'), base);
  assert.equal(JSON.stringify(base), snapshot);
  assert.equal({}.polluted, undefined);
});

test('sanitizeImportedSettings rejects non-object input', () => {
  const base = createDefaultSettings();
  for (const value of [null, undefined, 'settings', 42, [], true]) {
    assert.deepEqual(sanitizeImportedSettings(value, base), base);
  }
});

test('empty arrays are bounded instead of trusting a huge backup', () => {
  const notes = sanitizeNotes(Array.from({ length: 1000 }, (_, index) => ({ id: `n${index}`, title: `N${index}` })));
  assert.equal(notes.length, 500);
  assert.equal(new Set(notes.map((note) => note.id)).size, 500);
});
