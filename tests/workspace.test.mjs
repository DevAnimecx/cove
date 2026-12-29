import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SESSION_LIST_LIMIT,
  SESSION_NAME_MAX,
  SESSION_TAB_LIMIT,
  TAB_GROUP_COLORS,
  buildSessionRestorePlan,
  countSessionGroups,
  deleteSessionFromList,
  isSessionTabUrl,
  matchRestoredTabIds,
  normalizeSessionName,
  normalizeTabGroupColor,
  parseSessionUrls,
  planDomainGroups,
  recaptureSessionInList,
  renameSessionInList,
  sessionDefaultName,
  sessionGroupNameForTab,
  snapshotTabsForSession,
  summarizeWorkspace,
  tabGroupColorFor,
  tabGroupColorHex
} from '../src/lib/workspace.ts';

let nextTabId = 1;

function makeTab(overrides = {}) {
  const url = overrides.url ?? 'https://example.com/page';
  let domain = 'local';
  try {
    domain = new URL(url).hostname.replace(/^www\./, '') || 'local';
  } catch {
    // keep local fallback for non-URL strings
  }
  return {
    id: nextTabId++,
    windowId: 1,
    title: 'Tab',
    url,
    domain,
    active: false,
    pinned: false,
    audible: false,
    muted: false,
    discarded: false,
    lastAccessed: 1_000_000,
    estimatedRamMb: 120,
    unreadCount: 0,
    ...overrides
  };
}

function baseSessions() {
  return [
    {
      id: 's1',
      name: 'Alpha',
      createdAt: 100,
      context: 'work',
      tabs: [{ url: 'https://example.com/a', title: 'A', domain: 'example.com' }]
    },
    {
      id: 's2',
      name: 'Beta',
      createdAt: 200,
      context: 'personal',
      tabs: []
    }
  ];
}

test('normalizes tab group colours and derives deterministic palette colours', () => {
  assert.equal(TAB_GROUP_COLORS.length, 9);
  for (const color of TAB_GROUP_COLORS) {
    assert.equal(normalizeTabGroupColor(color), color);
    assert.match(tabGroupColorHex(color), /^#[0-9a-f]{6}$/);
  }
  assert.equal(normalizeTabGroupColor('teal'), 'grey');
  assert.equal(normalizeTabGroupColor(undefined), 'grey');
  assert.equal(normalizeTabGroupColor(42), 'grey');
  assert.equal(tabGroupColorHex('purple'), '#a855f7');
  assert.equal(tabGroupColorHex('not-a-colour'), '#8a94a6');

  const first = tabGroupColorFor('github.com');
  assert.equal(first, tabGroupColorFor('github.com'));
  assert.ok(TAB_GROUP_COLORS.includes(first));
});

test('accepts only credential-free http(s) session URLs', () => {
  assert.equal(isSessionTabUrl('https://example.com/a'), true);
  assert.equal(isSessionTabUrl('http://example.com/'), true);
  assert.equal(isSessionTabUrl('javascript:alert(1)'), false);
  assert.equal(isSessionTabUrl('data:text/html,hi'), false);
  assert.equal(isSessionTabUrl('file:///etc/passwd'), false);
  assert.equal(isSessionTabUrl('chrome://settings'), false);
  assert.equal(isSessionTabUrl('https://user:pass@example.com/secret'), false);
  assert.equal(isSessionTabUrl(''), false);
});

test('parseSessionUrls normalizes bare hosts, refuses hostile lines, dedupes, and caps', () => {
  const items = parseSessionUrls(`
    example.com/docs
    https://example.com/docs
    javascript:alert(1)
    data:text/html,<b>x</b>
    mailto:user@example.com
    ftp://example.com/file
    https://user:pass@example.com/private
    https://example.com/other
  `);
  assert.deepEqual(items, [
    { url: 'https://example.com/docs', title: 'example.com', domain: 'example.com' },
    { url: 'https://example.com/other', title: 'example.com', domain: 'example.com' }
  ]);

  const limited = parseSessionUrls(
    Array.from({ length: 10 }, (_, index) => `https://example.com/${index}`).join('\n'),
    3
  );
  assert.equal(limited.length, 3);
  assert.equal(parseSessionUrls('', 10).length, 0);
  assert.equal(parseSessionUrls('https://example.com/a', 0).length, 0);
});

test('sessionGroupNameForTab keeps named groups and falls back for unnamed browser groups', () => {
  assert.equal(
    sessionGroupNameForTab(
      makeTab({ groupTitle: '  My   Research  ', groupColor: 'purple', groupId: 4 })
    ),
    'My Research'
  );
  assert.equal(
    sessionGroupNameForTab(makeTab({ groupId: 3, groupColor: 'teal' })),
    'grey group'
  );
  assert.equal(
    sessionGroupNameForTab(makeTab({ groupId: 3, groupColor: 'orange' })),
    'orange group'
  );
  assert.equal(sessionGroupNameForTab(makeTab({ groupId: -1 })), undefined);
  assert.equal(sessionGroupNameForTab(makeTab({})), undefined);
  assert.equal(
    sessionGroupNameForTab(makeTab({ groupTitle: 'g'.repeat(150) })).length,
    80
  );
});

test('snapshotTabsForSession filters by window, http(s), dedupes, keeps groups/pins, and caps', () => {
  const tabs = [
    makeTab({
      id: 1,
      inCurrentWindow: true,
      url: 'https://example.com/a',
      title: 'A',
      groupTitle: 'Research',
      groupColor: 'purple',
      pinned: true
    }),
    makeTab({
      id: 2,
      inCurrentWindow: true,
      url: 'https://example.com/a',
      title: 'A duplicate'
    }),
    makeTab({ id: 3, inCurrentWindow: true, url: 'chrome://settings', title: 'Settings' }),
    makeTab({
      id: 4,
      windowId: 2,
      inCurrentWindow: false,
      url: 'https://other.test/b',
      title: 'Other'
    }),
    makeTab({
      id: 5,
      inCurrentWindow: true,
      url: 'https://example.com/c',
      title: 'C',
      groupTitle: '   ',
      groupId: 4,
      groupColor: 'teal'
    }),
    makeTab({
      id: 6,
      inCurrentWindow: true,
      url: 'https://user:pass@example.com/secret',
      title: 'Credentials'
    }),
    makeTab({ id: 7, inCurrentWindow: true, url: 'https://example.com/d', title: 'D' })
  ];

  const current = snapshotTabsForSession(tabs, 'current');
  assert.deepEqual(
    current.map((item) => item.url),
    ['https://example.com/a', 'https://example.com/c', 'https://example.com/d']
  );
  assert.deepEqual(current[0], {
    url: 'https://example.com/a',
    title: 'A',
    domain: 'example.com',
    groupName: 'Research',
    pinned: true
  });
  assert.equal(current[1].groupName, 'grey group');
  assert.equal(current[1].pinned, undefined);
  assert.equal(current[2].groupName, undefined);

  const all = snapshotTabsForSession(tabs, 'all');
  assert.deepEqual(
    all.map((item) => item.url),
    [
      'https://example.com/a',
      'https://other.test/b',
      'https://example.com/c',
      'https://example.com/d'
    ]
  );

  const many = Array.from({ length: 150 }, (_, index) =>
    makeTab({ url: `https://example.com/${index}`, title: `Tab ${index}` })
  );
  assert.equal(snapshotTabsForSession(many).length, SESSION_TAB_LIMIT);
  assert.equal(SESSION_TAB_LIMIT, 100);
});

test('buildSessionRestorePlan normalizes URLs, carries pins, and clusters groups case-insensitively', () => {
  const longGroup = 'x'.repeat(120);
  const session = {
    id: 's-plan',
    name: 'Plan',
    createdAt: 10,
    context: 'work',
    tabs: [
      {
        url: 'https://example.com/a',
        title: 'A',
        domain: 'example.com',
        pinned: true,
        groupName: ' Reading '
      },
      { url: 'javascript:alert(1)', title: 'Bad', domain: 'bad' },
      {
        url: 'https://example.com/b',
        title: 'B',
        domain: 'example.com',
        groupName: 'reading'
      },
      { url: 'https://example.com/a', title: 'Dup', domain: 'example.com' },
      {
        url: 'https://example.com/c',
        title: 'C',
        domain: 'example.com',
        groupName: longGroup
      },
      {
        url: 'https://user:pass@example.com/secret',
        title: 'Credentials',
        domain: 'example.com'
      }
    ]
  };

  const plan = buildSessionRestorePlan(session);
  assert.deepEqual(plan.urls, [
    'https://example.com/a',
    'https://example.com/b',
    'https://example.com/c'
  ]);
  assert.deepEqual(plan.pinnedIndices, [0]);
  assert.equal(plan.groups.length, 2);
  assert.deepEqual(plan.groups[0], {
    title: 'Reading',
    color: tabGroupColorFor('Reading'),
    indices: [0, 1]
  });
  assert.equal(plan.groups[1].title.length, 80);
  assert.equal(plan.groups[1].title, longGroup.slice(0, 80));
  assert.equal(plan.groups[1].color, tabGroupColorFor(longGroup.slice(0, 80)));
  assert.deepEqual(plan.groups[1].indices, [2]);
  assert.equal(countSessionGroups(session), 2);
});

test('matchRestoredTabIds pairs planned URLs by normalized URL with positional fallback', () => {
  assert.deepEqual(
    matchRestoredTabIds(
      ['https://example.com/a', 'https://example.com/b'],
      [
        { id: 11, url: 'https://example.com/a' },
        { id: 12, url: 'https://example.com/a' },
        { id: 30, url: 'https://example.com/b' }
      ]
    ),
    [11, 30]
  );

  assert.deepEqual(
    matchRestoredTabIds(
      ['https://example.com/a', 'chrome-extension://restricted/c'],
      [
        { id: 5, pendingUrl: 'https://example.com/a' },
        { id: 6, url: 'chrome://newtab/' }
      ]
    ),
    [5, 6]
  );

  assert.deepEqual(matchRestoredTabIds(['https://example.com/a'], [{ url: 'https://example.com/a' }]), [
    undefined
  ]);
});

test('planDomainGroups groups only ungrouped, unpinned, http(s) tabs per window', () => {
  const tabs = [
    makeTab({ id: 1, windowId: 1, url: 'https://github.com/a' }),
    makeTab({ id: 2, windowId: 1, url: 'https://github.com/b' }),
    makeTab({ id: 3, windowId: 2, url: 'https://github.com/c' }),
    makeTab({ id: 4, windowId: 2, url: 'https://docs.example.com/1' }),
    makeTab({ id: 5, windowId: 2, url: 'https://docs.example.com/2' }),
    makeTab({ id: 6, windowId: 1, url: 'https://news.example.com/1' }),
    makeTab({ id: 7, windowId: 1, url: 'https://news.example.com/2' }),
    makeTab({ id: 8, windowId: 1, url: 'https://news.example.com/3' }),
    makeTab({ id: 9, windowId: 1, url: 'https://pinned.test/a', pinned: true }),
    makeTab({ id: 10, windowId: 1, url: 'https://pinned.test/b', pinned: true }),
    makeTab({ id: 11, windowId: 1, url: 'https://grouped.test/a', groupTitle: 'Old' }),
    makeTab({ id: 12, windowId: 1, url: 'https://grouped.test/b', groupTitle: 'Old' }),
    makeTab({ id: 13, windowId: 1, url: 'https://grouped.test/c', groupId: 5 }),
    makeTab({ id: 14, windowId: 1, url: 'https://grouped.test/d', groupId: 5 }),
    makeTab({ id: 15, windowId: 1, url: 'https://local.test/x', discarded: true }),
    makeTab({ id: 16, windowId: 1, url: 'https://local.test/y', discarded: true }),
    makeTab({ id: 17, windowId: 1, url: 'chrome://settings', domain: 'chrome' }),
    makeTab({ id: 18, windowId: 1, url: 'chrome://settings/2', domain: 'chrome' }),
    makeTab({ id: 19, windowId: 1, domain: 'newtab', url: 'chrome://newtab' }),
    makeTab({ id: 20, windowId: 1, domain: 'newtab', url: 'chrome://newtab/' })
  ];

  const plans = planDomainGroups(tabs);
  assert.deepEqual(plans, [
    {
      windowId: 1,
      domain: 'news.example.com',
      title: 'news',
      color: tabGroupColorFor('news.example.com'),
      tabIds: [6, 7, 8]
    },
    {
      windowId: 2,
      domain: 'docs.example.com',
      title: 'docs',
      color: tabGroupColorFor('docs.example.com'),
      tabIds: [4, 5]
    },
    {
      windowId: 1,
      domain: 'github.com',
      title: 'github',
      color: tabGroupColorFor('github.com'),
      tabIds: [1, 2]
    }
  ]);
});

test('summarizeWorkspace reports windows, groups, pins, audio, and suspended tabs', () => {
  const tabs = [
    makeTab({
      id: 1,
      windowId: 1,
      pinned: true,
      url: 'https://a.test/1',
      groupTitle: 'Research',
      groupColor: 'purple'
    }),
    makeTab({
      id: 2,
      windowId: 1,
      url: 'https://a.test/2',
      groupTitle: 'Research',
      groupColor: 'purple'
    }),
    makeTab({
      id: 3,
      windowId: 1,
      url: 'https://b.test/1',
      groupId: 3,
      groupTitle: '',
      groupColor: 'teal'
    }),
    makeTab({
      id: 4,
      windowId: 2,
      url: 'https://b.test/2',
      groupId: 3,
      groupTitle: '',
      groupColor: 'blue'
    }),
    makeTab({ id: 5, windowId: 1, url: 'https://c.test/1', audible: true }),
    makeTab({ id: 6, windowId: 1, url: 'https://d.test/1', discarded: true }),
    makeTab({ id: 7, windowId: 2, url: 'chrome://settings', domain: 'settings' })
  ];

  const summary = summarizeWorkspace(tabs);
  assert.equal(summary.totalTabs, 7);
  assert.equal(summary.httpTabs, 6);
  assert.equal(summary.windowCount, 2);
  assert.equal(summary.groupCount, 3);
  assert.equal(summary.pinnedCount, 1);
  assert.equal(summary.audioCount, 1);
  assert.equal(summary.suspendedCount, 1);
  assert.deepEqual(
    summary.groups.map((group) => [group.title, group.color, group.count, group.windowId]),
    [
      ['Research', 'purple', 2, 1],
      ['blue group', 'blue', 1, 2],
      ['grey group', 'grey', 1, 1]
    ]
  );
});

test('normalizeSessionName and sessionDefaultName keep names local, trimmed, and bounded', () => {
  assert.equal(normalizeSessionName('  My   Research\tSession  '), 'My Research Session');
  assert.equal(normalizeSessionName('  '), '');
  assert.equal(normalizeSessionName(undefined), '');
  assert.equal(normalizeSessionName(123), '');
  assert.equal(normalizeSessionName('z'.repeat(200)).length, SESSION_NAME_MAX);
  assert.equal(SESSION_NAME_MAX, 120);

  const work = sessionDefaultName('work', new Date(2026, 2, 20, 9, 41));
  const personal = sessionDefaultName('personal', new Date(2026, 2, 20, 9, 41));
  assert.match(work, /^Work · .*:41/);
  assert.match(personal, /^Personal · .*:41/);
  assert.ok(work.length <= SESSION_NAME_MAX);
  assert.ok(personal.length <= SESSION_NAME_MAX);
  assert.equal(SESSION_LIST_LIMIT, 200);
});

test('renameSessionInList, recaptureSessionInList, and deleteSessionFromList update immutably', () => {
  const sessions = baseSessions();
  const renamed = renameSessionInList(sessions, 's1', '  Gamma   Delta ');
  assert.equal(renamed[0].name, 'Gamma Delta');
  assert.equal(sessions[0].name, 'Alpha');
  assert.equal(renamed[1], sessions[1]);
  assert.equal(renameSessionInList(sessions, 's1', '   '), sessions);
  assert.equal(renameSessionInList(sessions, 'missing', 'New'), sessions);
  assert.equal(renameSessionInList(sessions, 's1', 'n'.repeat(150))[0].name.length, 120);

  const tabs = [
    makeTab({ url: 'https://example.com/a', title: 'A' }),
    makeTab({ url: 'https://example.com/b', title: 'B' }),
    makeTab({ url: 'https://example.com/a', title: 'A dup' }),
    makeTab({ url: 'chrome://settings', title: 'Settings' }),
    makeTab({ windowId: 2, inCurrentWindow: false, url: 'https://other.test/c', title: 'C' })
  ];

  const recaptured = recaptureSessionInList(sessions, 's1', tabs, 'current', 12345);
  assert.equal(recaptured.updated, true);
  assert.equal(recaptured.count, 2);
  assert.equal(recaptured.sessions[0].updatedAt, 12345);
  assert.deepEqual(
    recaptured.sessions[0].tabs.map((tab) => tab.url),
    ['https://example.com/a', 'https://example.com/b']
  );
  assert.equal(sessions[0].updatedAt, undefined);
  assert.equal(sessions[0].tabs.length, 1);
  assert.equal(recaptured.sessions[1], sessions[1]);

  const recapturedAll = recaptureSessionInList(sessions, 's1', tabs, 'all', 54321);
  assert.equal(recapturedAll.count, 3);
  assert.equal(recapturedAll.sessions[0].updatedAt, 54321);

  const empty = recaptureSessionInList(sessions, 's1', [], 'current', 99);
  assert.equal(empty.updated, false);
  assert.equal(empty.count, 0);
  assert.equal(empty.sessions, sessions);

  const missing = recaptureSessionInList(sessions, 'missing', tabs, 'current', 99);
  assert.equal(missing.updated, false);
  assert.equal(missing.count, 2);
  assert.equal(missing.sessions, sessions);

  const deleted = deleteSessionFromList(sessions, 's1');
  assert.deepEqual(
    deleted.map((session) => session.id),
    ['s2']
  );
  assert.equal(sessions.length, 2);
});
