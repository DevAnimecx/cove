import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURATED_WALLPAPERS,
  DEFAULT_QUICKLINK_GROUPS,
  DEFAULT_QUICKLINKS,
  DEFAULT_ROOMS,
  DEFAULT_RSS_FEEDS,
  DEFAULT_WORLDS,
  MAX_CUSTOM_WORLDS,
  STARTER_RSS_CATALOG,
  createDefaultSettings
} from '../src/lib/defaults.ts';

test('bundles exactly eight local, unique scenic wallpapers', () => {
  assert.equal(CURATED_WALLPAPERS.length, 8);
  assert.equal(new Set(CURATED_WALLPAPERS.map((scene) => scene.id)).size, 8);
  assert.equal(new Set(CURATED_WALLPAPERS.map((scene) => scene.localUrl)).size, 8);
  for (const scene of CURATED_WALLPAPERS) {
    assert.match(scene.localUrl, /^\/wallpapers\/[a-z0-9-]+\.jpg$/);
    assert.match(scene.accentHex, /^#[0-9a-f]{6}$/i);
    assert.ok(scene.recommendedTheme === 'dark' || scene.recommendedTheme === 'light');
    assert.ok(scene.luminance >= 0 && scene.luminance <= 1);
    assert.ok(scene.heroLuminance >= 0 && scene.heroLuminance <= 1);
    assert.ok(scene.unsplashUrl.startsWith('https://'));
    assert.ok(scene.css.length > 0);
  }
});

test('boots into the calm, local-first default contract', () => {
  const settings = createDefaultSettings();
  assert.equal(settings.version, 11);
  assert.equal(settings.onboardingDismissed, false);
  assert.deepEqual(settings.reader, { fontMode: 'serif', fontScale: 'md', paperTone: 'glass' });
  assert.deepEqual(settings.mind, { enabled: false, endpoint: '', model: '' });
  assert.equal(settings.focus.dismissedSoundKey, '');
  assert.equal(settings.focus.soundMix.brown, 0);
  assert.equal(settings.layoutDensity, 'balanced');
  assert.equal(settings.theme, 'dark');
  assert.equal(settings.preset, 'cobalt');
  assert.equal(settings.language, 'en');
  assert.equal(settings.discoverOptIn, true);
  assert.equal(settings.rssOptIn, true);
  assert.equal(settings.background.cloud, undefined);
  assert.equal(settings.smartEngine.enabled, true);
  assert.equal(settings.smartEngine.autonomyMode, 'autonomous');
  assert.equal(settings.smartEngine.whisperMode, true);
  assert.equal(settings.focus.streakDays, 0);
  assert.deepEqual(settings.focus.history, []);
  assert.equal(settings.focus.totalFocusMinutes, 0);
  assert.ok(settings.weather.latitude >= -90 && settings.weather.latitude <= 90);
  assert.ok(settings.weather.longitude >= -180 && settings.weather.longitude <= 180);
});

test('ships real quick-link groups without duplicate identifiers', () => {
  assert.ok(DEFAULT_QUICKLINK_GROUPS.length >= 2);
  assert.equal(
    new Set(DEFAULT_QUICKLINK_GROUPS.map((group) => group.id)).size,
    DEFAULT_QUICKLINK_GROUPS.length
  );
  assert.ok(DEFAULT_QUICKLINKS.length >= 5);
  assert.equal(
    new Set(DEFAULT_QUICKLINKS.map((link) => link.id)).size,
    DEFAULT_QUICKLINKS.length
  );
  for (const link of DEFAULT_QUICKLINKS) {
    assert.match(link.url, /^https:\/\//);
    assert.ok(link.title.length > 0);
    assert.ok(
      DEFAULT_QUICKLINK_GROUPS.some((group) => group.id === link.groupId),
      `quick link ${link.title} points at a missing group`
    );
  }
});

test('ships three calm starter rooms and keeps the default room aligned with widgets', () => {
  assert.deepEqual(
    DEFAULT_ROOMS.map((room) => room.name),
    ['Plan', 'Read', 'Write']
  );
  assert.equal(new Set(DEFAULT_ROOMS.map((room) => room.id)).size, DEFAULT_ROOMS.length);

  const settings = createDefaultSettings();
  assert.equal(settings.rooms.length, 3);
  assert.equal(settings.activeRoomId, 'room-plan');
  assert.ok(settings.rooms.some((room) => room.id === settings.activeRoomId));

  // The Plan room mirrors the classic widget visibility and all quick-link groups.
  const plan = settings.rooms.find((room) => room.id === 'room-plan');
  for (const widget of settings.widgets) {
    assert.equal(plan.widgetVisibility[widget.type], widget.visible, widget.type);
  }
  assert.deepEqual(
    plan.quickLinkGroupIds,
    DEFAULT_QUICKLINK_GROUPS.map((group) => group.id)
  );
  assert.equal(plan.atmosphere.preset, settings.preset);
  assert.equal(plan.atmosphere.backgroundType, settings.background.type);
  assert.equal(plan.sound.neuralMode, settings.focus.neuralMode);

  for (const room of settings.rooms) {
    assert.ok(room.id && room.name);
    assert.ok(room.quickLinkGroupIds.length > 0);
    assert.ok(room.quickLinkGroupIds.every((id) => DEFAULT_QUICKLINK_GROUPS.some((g) => g.id === id)));
    assert.equal(typeof room.widgetVisibility.notes, 'boolean');
    assert.equal(typeof room.sound.soundMix.rain, 'number');
  }

  // Each call returns detached room objects.
  const second = createDefaultSettings();
  second.rooms[0].name = 'Changed';
  assert.equal(createDefaultSettings().rooms[0].name, 'Plan');
});

test('ships five built-in starter Worlds as offline scene + optics presets', () => {
  assert.equal(MAX_CUSTOM_WORLDS, 12);
  assert.equal(DEFAULT_WORLDS.length, 5);
  assert.equal(new Set(DEFAULT_WORLDS.map((world) => world.id)).size, 5);
  assert.equal(new Set(DEFAULT_WORLDS.map((world) => world.name)).size, 5);

  const settings = createDefaultSettings();
  assert.deepEqual(settings.worlds, DEFAULT_WORLDS);
  for (const world of settings.worlds) {
    assert.equal(world.builtIn, true);
    assert.ok(world.id.startsWith('world-'));
    assert.ok(world.name.length > 0 && world.subtitle.length > 0);
    assert.ok(['cobalt', 'harbor', 'nordic', 'cedar', 'dusk'].includes(world.preset));
    assert.ok(['cloud', 'wallpaper', 'gradient', 'solid'].includes(world.background.type));
    assert.match(world.background.solidColor, /^#[0-9a-f]{6}$/i);
    assert.ok(world.background.curatedIndex >= 0 && world.background.curatedIndex <= 7);
    assert.ok(world.background.dim >= 0 && world.background.dim <= 0.65);
    assert.ok(world.background.blur >= 0 && world.background.blur <= 40);
    assert.ok(world.background.brightness >= 0.68 && world.background.brightness <= 1.32);
    assert.ok(world.background.contrast >= 0.88 && world.background.contrast <= 1.22);
    assert.ok(world.background.vignette >= 0 && world.background.vignette <= 1);
    // Worlds never embed local upload blobs or remote asset URLs.
    assert.equal(world.background.localDataUrl, undefined);
    assert.equal(world.background.url, undefined);
    assert.equal(world.background.type === 'local', false);
  }

  // createDefaultSettings returns detached Worlds.
  settings.worlds[0].name = 'Changed';
  settings.worlds[0].background.dim = 0.5;
  assert.equal(createDefaultSettings().worlds[0].name, 'Cloud Sanctuary');
  assert.notEqual(createDefaultSettings().worlds[0].background.dim, 0.5);
});

test('RSS catalogues contain unique HTTPS feeds', () => {
  for (const feed of [...DEFAULT_RSS_FEEDS, ...STARTER_RSS_CATALOG]) {
    assert.match(feed.url, /^https:\/\//);
    assert.ok(feed.title.length > 0);
  }
  const starterUrls = STARTER_RSS_CATALOG.map((feed) => feed.url);
  assert.equal(new Set(starterUrls).size, starterUrls.length);
});
