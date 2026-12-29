import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EVERYWHERE_BACKUP_LIMIT,
  buildEverywhereExport,
  buildNoteFromCapture,
  buildReadLaterFromCapture,
  createEmptyEverywhereData,
  everywhereCounts,
  everywhereId,
  parseEverywhereImport
} from '../src/lib/everywhere.ts';
import { BACKUP_SCHEMA_VERSION, SETTINGS_SCHEMA_VERSION } from '../src/lib/migrations.ts';
import { createDefaultSettings } from '../src/lib/defaults.ts';

function sampleData() {
  const settings = createDefaultSettings();
  settings.reader = { fontMode: 'sans', fontScale: 'lg', paperTone: 'paper' };
  return {
    settings,
    smartMemory: {
      version: 4,
      totalSwitches: 12,
      transitions: [],
      affinity: {},
      sceneCounts: {},
      dismissedSuggestions: [],
      updatedAt: 1_710_000_000_000
    },
    quickLinkGroups: [{ id: 'g1', name: 'Harbor', context: 'both' }],
    quickLinks: [
      { id: 'q1', title: 'Tide chart', url: 'https://example.test/tides', groupId: 'g1' }
    ],
    notes: [
      {
        id: 'n1',
        title: 'Tide notes',
        content: '- [ ] check the gauge\n- [x] call harbor',
        pinned: true,
        updatedAt: 1_710_000_000_000
      }
    ],
    captures: [
      { id: 'c1', kind: 'task', text: 'Review ferry schedule', createdAt: 1_710_000_000_000 },
      {
        id: 'c2',
        kind: 'link',
        text: 'Harbor piece',
        url: 'https://example.test/harbor',
        createdAt: 1_710_000_000_000
      }
    ],
    sessions: [
      {
        id: 's1',
        name: 'Morning reading',
        createdAt: 1_710_000_000_000,
        context: 'personal',
        tabs: [{ url: 'https://example.test/harbor', title: 'Harbor piece' }]
      }
    ],
    readLater: [
      {
        id: 'r1',
        url: 'https://example.test/story/tide-pools',
        title: 'The quiet return of the tide pools',
        domain: 'example.test',
        contentHtml: '<p>Volunteers logged 4,200 hours and native kelp doubled.</p>',
        note: 'Weekend read',
        tags: ['coast', 'longform'],
        addedAt: 1_710_000_000_000,
        read: false
      }
    ],
    rssFeeds: [{ id: 'f1', title: 'Harbor Review', url: 'https://example.test/feed.xml' }],
    countdowns: [{ id: 'd1', label: 'Low tide', targetDate: '2026-06-01', createdAt: 1_710_000_000_000 }]
  };
}

test('Everywhere export builds an extension-compatible CoveFullExport without secrets', () => {
  const data = sampleData();
  const payload = buildEverywhereExport(data, new Date('2026-04-01T10:00:00.000Z'));

  assert.equal(payload.app, 'Cove');
  assert.equal(payload.version, BACKUP_SCHEMA_VERSION);
  assert.equal(payload.exportedAt, '2026-04-01T10:00:00.000Z');
  assert.equal(payload.settings.version, SETTINGS_SCHEMA_VERSION);
  assert.deepEqual(payload.notes, data.notes);
  assert.deepEqual(payload.readLater, data.readLater);
  assert.deepEqual(payload.captures, data.captures);
  assert.deepEqual(payload.sessions, data.sessions);
  assert.deepEqual(payload.quickLinks, data.quickLinks);
  assert.deepEqual(payload.quickLinkGroups, data.quickLinkGroups);
  assert.deepEqual(payload.rssFeeds, data.rssFeeds);
  assert.deepEqual(payload.countdowns, data.countdowns);
  assert.deepEqual(payload.smartMemory, data.smartMemory);

  // Export must be a deep copy, never live references to local state.
  payload.notes[0].title = 'Mutated';
  assert.equal(data.notes[0].title, 'Tide notes');

  // API keys live only in memory/sessionStorage, never in settings or backups.
  const text = JSON.stringify(payload);
  assert.ok(!/api[-_]?key|authorization|bearer/i.test(text));
  assert.equal('apiKey' in payload.settings.mind, false);
});

test('Everywhere import round-trips its own export and keeps every local collection', () => {
  const data = sampleData();
  const json = JSON.stringify(buildEverywhereExport(data, 1_710_000_100_000));
  const result = parseEverywhereImport(json);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.deepEqual(result.counts, { readLater: 1, notes: 1, captures: 2, sessions: 1 });
  assert.equal(result.data.settings.version, 11);
  assert.equal(result.data.settings.reader.fontScale, 'lg');
  assert.equal(result.data.notes[0].pinned, true);
  assert.equal(result.data.captures[0].done, undefined);
  assert.deepEqual(result.data.readLater[0].tags, ['coast', 'longform']);
  assert.equal(result.data.readLater[0].contentHtml.includes('<p>'), true);
  assert.equal(result.data.quickLinks[0].url, 'https://example.test/tides');
  assert.equal(result.data.rssFeeds[0].title, 'Harbor Review');
  assert.equal(result.data.countdowns[0].label, 'Low tide');
  assert.equal(result.data.smartMemory.version, 4);
});

test('Everywhere import accepts an extension style backup and migrates legacy settings', () => {
  const legacy = createDefaultSettings();
  legacy.version = 10;
  delete legacy.reader;
  delete legacy.mind;
  legacy.focus = {
    ...legacy.focus,
    soundMix: { ...legacy.focus.soundMix }
  };
  delete legacy.focus.soundMix.brown;
  delete legacy.focus.dismissedSoundKey;

  const backup = {
    exportedAt: '2026-03-01T08:00:00.000Z',
    app: 'Cove',
    version: 7,
    settings: legacy,
    quickLinkGroups: [{ id: 'g1', name: 'Harbor', context: 'both' }],
    quickLinks: [
      { id: 'q1', title: 'Tide chart', url: 'https://example.test/tides', groupId: 'g1' }
    ],
    notes: [
      { id: 'n1', title: 'Extension note', content: 'From the new tab', pinned: false, updatedAt: 1 }
    ],
    captures: [
      { id: 'c1', kind: 'task', text: 'Captured in extension', createdAt: 1 },
      { id: 'bad-link', kind: 'link', text: 'Bad link', url: 'javascript:alert(1)', createdAt: 1 }
    ],
    sessions: [
      {
        id: 's1',
        name: 'Extension session',
        createdAt: 1,
        context: 'work',
        tabs: [{ url: 'https://example.test/a', title: 'A' }]
      }
    ],
    readLater: [
      {
        id: 'r1',
        url: 'https://example.test/story',
        title: 'Extension read later',
        domain: 'example.test',
        tags: ['  Coast  ', 'coast', 'Night', 'x'.repeat(60)],
        addedAt: 1,
        read: false
      },
      {
        id: 'bad-rl',
        url: 'javascript:alert(1)',
        title: 'Rejected',
        domain: 'evil.test',
        addedAt: 1
      }
    ],
    rssFeeds: [],
    countdowns: []
  };

  const result = parseEverywhereImport(JSON.stringify(backup));
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.data.settings.version, SETTINGS_SCHEMA_VERSION);
  assert.equal(result.data.settings.focus.soundMix.brown, 0);
  assert.equal(result.data.settings.focus.soundMix.waves, 0);
  assert.equal(result.data.settings.focus.dismissedSoundKey, '');
  assert.deepEqual(result.data.settings.reader, {
    fontMode: 'serif',
    fontScale: 'md',
    paperTone: 'glass'
  });
  assert.equal(result.data.settings.mind.enabled, false);
  assert.equal(result.data.notes[0].title, 'Extension note');
  assert.equal(result.data.captures.length, 1, 'javascript: link capture is dropped');
  assert.equal(result.data.readLater.length, 1, 'javascript: read-later URL is dropped');
  assert.deepEqual(result.data.readLater[0].tags, ['coast', 'night', 'x'.repeat(40)]);
  assert.deepEqual(result.counts, { readLater: 1, notes: 1, captures: 1, sessions: 1 });
});

test('Everywhere import rejects malformed, foreign, oversized, and non-object backups', () => {
  const cases = [
    ['', /Choose a Cove JSON backup/i],
    ['   ', /Choose a Cove JSON backup/i],
    ['{not json', /Could not parse JSON/i],
    ['[]', /Invalid Cove backup/i],
    ['null', /Invalid Cove backup/i],
    ['"text"', /Invalid Cove backup/i],
    [JSON.stringify({ app: 'Other', settings: createDefaultSettings() }), /Expected a Cove JSON export/i],
    [JSON.stringify({ app: 'Cove' }), /Expected a Cove JSON export/i],
    [JSON.stringify({ app: 'Cove', settings: [] }), /Expected a Cove JSON export/i]
  ];
  for (const [raw, pattern] of cases) {
    const result = parseEverywhereImport(raw);
    assert.equal(result.ok, false, `expected rejection for ${raw.slice(0, 32)}`);
    if (!result.ok) assert.match(result.error, pattern);
  }

  const overLimit = `{"pad":"${'a'.repeat(EVERYWHERE_BACKUP_LIMIT + 1)}"}`;
  const oversized = parseEverywhereImport(overLimit);
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.match(oversized.error, /too large/i);
});

test('Everywhere import falls back to default rooms/settings when migrated rooms are empty', () => {
  const settings = createDefaultSettings();
  settings.rooms = [];
  const result = parseEverywhereImport(
    JSON.stringify({
      app: 'Cove',
      version: 7,
      settings,
      notes: [],
      readLater: [],
      captures: [],
      sessions: [],
      quickLinks: [],
      quickLinkGroups: [],
      rssFeeds: [],
      countdowns: []
    })
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.ok(result.data.settings.rooms.length > 0);
});

test('Capture conversion builds Read Later items and notes without touching storage', () => {
  const linkCapture = {
    id: 'c1',
    kind: 'link',
    text: 'Harbor piece',
    url: 'https://example.test/harbor',
    createdAt: 1
  };
  const readLater = buildReadLaterFromCapture(linkCapture, 1_710_000_000_000);
  assert.ok(readLater);
  assert.equal(readLater.url, 'https://example.test/harbor');
  assert.equal(readLater.title, 'Harbor piece');
  assert.equal(readLater.domain, 'example.test');
  assert.equal(readLater.note, 'Harbor piece');
  assert.equal(readLater.read, false);
  assert.equal(readLater.addedAt, 1_710_000_000_000);
  assert.match(readLater.id, /^rl-/);

  // Non-link captures and unsafe link captures never become Read Later items.
  assert.equal(buildReadLaterFromCapture({ id: 'c2', kind: 'task', text: 'Do it', createdAt: 1 }), null);
  assert.equal(
    buildReadLaterFromCapture({ id: 'c3', kind: 'link', text: 'Bad', url: 'javascript:alert(1)', createdAt: 1 }),
    null
  );

  const taskNote = buildNoteFromCapture({ id: 'c4', kind: 'task', text: 'Review ferry schedule', createdAt: 1 });
  assert.ok(taskNote);
  assert.equal(taskNote.title, 'Review ferry schedule');
  assert.equal(taskNote.content, '- [ ] Review ferry schedule');
  assert.equal(taskNote.pinned, false);

  const thoughtNote = buildNoteFromCapture({ id: 'c5', kind: 'note', text: 'Line one\nLine two', createdAt: 1 });
  assert.ok(thoughtNote);
  assert.equal(thoughtNote.title, 'Line one');
  assert.equal(thoughtNote.content, 'Line one\nLine two');

  assert.equal(buildNoteFromCapture(linkCapture), null);
});

test('Everywhere ids and counts stay small, prefixed, and deterministic', () => {
  const id = everywhereId('note', 1_710_000_000_000);
  assert.match(id, /^note-[a-z0-9]+-[a-z0-9]+$/);
  assert.notEqual(everywhereId('note', 1_710_000_000_000), id);

  const empty = createEmptyEverywhereData();
  assert.equal(empty.settings.version, SETTINGS_SCHEMA_VERSION);
  assert.deepEqual(everywhereCounts(empty), { readLater: 0, notes: 0, captures: 0, sessions: 0 });

  const exported = buildEverywhereExport({ ...empty, captures: [] });
  assert.equal(exported.captures.length, 0);
  assert.equal(parseEverywhereImport(JSON.stringify(exported)).ok, true);
});
