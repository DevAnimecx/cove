import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_WALLPAPERS, DEFAULT_WORLDS, createDefaultSettings } from '../src/lib/defaults.ts';
import {
  WORLD_NAME_MAX,
  countCustomWorlds,
  hasWorldNameConflict,
  normalizeWorldName,
  sceneForIndex,
  worldBackgroundFromLive,
  worldMatchesLive,
  worldSceneLabel,
  worldSwatch
} from '../src/lib/worlds.ts';

const customWorld = {
  id: 'world-morning-harbor',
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
};

test('sceneForIndex wraps, truncates, and safely falls back to the bundled scenes', () => {
  assert.equal(sceneForIndex(0), CURATED_WALLPAPERS[0]);
  assert.equal(sceneForIndex(7), CURATED_WALLPAPERS[7]);
  assert.equal(sceneForIndex(8), CURATED_WALLPAPERS[0]);
  assert.equal(sceneForIndex(2.9), CURATED_WALLPAPERS[2]);
  assert.equal(sceneForIndex(-1), CURATED_WALLPAPERS[7]);
  assert.equal(sceneForIndex(-9), CURATED_WALLPAPERS[7]);
  assert.equal(sceneForIndex(Number.NaN), CURATED_WALLPAPERS[0]);
});

test('worldSceneLabel describes cloud, solid, wallpaper, and gradient Worlds', () => {
  assert.equal(worldSceneLabel(DEFAULT_WORLDS[0]), 'Cloud Orb');
  assert.equal(
    worldSceneLabel({
      ...customWorld,
      background: { ...customWorld.background, type: 'solid', solidColor: '#112233' }
    }),
    '#112233'
  );
  assert.equal(worldSceneLabel(customWorld), CURATED_WALLPAPERS[7].label);
  assert.equal(
    worldSceneLabel({
      ...customWorld,
      background: { ...customWorld.background, type: 'gradient', curatedIndex: 6 }
    }),
    `${CURATED_WALLPAPERS[6].label} gradient`
  );
  // Out-of-range indices wrap instead of throwing.
  assert.equal(
    worldSceneLabel({
      ...customWorld,
      background: { ...customWorld.background, type: 'wallpaper', curatedIndex: 99 }
    }),
    CURATED_WALLPAPERS[99 % CURATED_WALLPAPERS.length].label
  );
});

test('worldSwatch returns trusted CSS-only colours or bundled scene gradients', () => {
  assert.equal(
    worldSwatch({ ...customWorld, background: { ...customWorld.background, type: 'solid', solidColor: '#112233' } }),
    '#112233'
  );
  const cloudSwatch = worldSwatch(DEFAULT_WORLDS[0]);
  assert.match(cloudSwatch, /^radial-gradient\(/);
  assert.equal(worldSwatch(customWorld), CURATED_WALLPAPERS[7].css);
  assert.equal(
    worldSwatch({ ...customWorld, background: { ...customWorld.background, type: 'gradient', curatedIndex: 6 } }),
    CURATED_WALLPAPERS[6].css
  );
});

test('worldBackgroundFromLive captures bundled scenes and optics and refuses local uploads', () => {
  const live = {
    type: 'curated',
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
    chameleonAccent: true,
    localDataUrl: 'data:image/png;base64,AAAA',
    url: 'https://example.com/remote.jpg'
  };
  const captured = worldBackgroundFromLive(live);
  assert.deepEqual(captured, {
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
  });
  assert.equal('localDataUrl' in captured, false);
  assert.equal('url' in captured, false);

  // Existing World background types pass through; local uploads return null.
  for (const type of ['cloud', 'wallpaper', 'gradient', 'solid']) {
    const result = worldBackgroundFromLive({ ...live, type });
    assert.equal(result.type, type);
  }
  assert.equal(worldBackgroundFromLive({ ...live, type: 'local' }), null);
});

test('worldMatchesLive compares preset, scene, and optics with a small tolerance', () => {
  const world = customWorld;
  const live = { ...world.background };
  assert.equal(worldMatchesLive(world, live, world.preset), true);

  // Tolerance absorbs float noise from range inputs, but real drift breaks the match.
  assert.equal(worldMatchesLive(world, { ...live, dim: live.dim + 0.004 }, world.preset), true);
  assert.equal(worldMatchesLive(world, { ...live, dim: live.dim + 0.006 }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, brightness: live.brightness - 0.006 }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, contrast: live.contrast + 0.02 }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, blur: 3 }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, vignette: 0.2 }, world.preset), false);

  // Preset, scene type, scene identity, and toggles all participate.
  assert.equal(worldMatchesLive(world, live, 'cobalt'), false);
  assert.equal(worldMatchesLive(world, { ...live, type: 'curated' }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, curatedIndex: 6 }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, gradientId: 'zen-garden' }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, solidColor: '#000000' }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, fit: 'contain' }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, autoBrightness: false }, world.preset), false);
  assert.equal(worldMatchesLive(world, { ...live, chameleonAccent: false }, world.preset), false);
});

test('normalizeWorldName collapses whitespace and respects the name limit', () => {
  assert.equal(WORLD_NAME_MAX, 40);
  assert.equal(normalizeWorldName('  Morning   Harbor  '), 'Morning Harbor');
  assert.equal(normalizeWorldName('A\tB\nC'), 'A B C');
  assert.equal(normalizeWorldName(''), '');
  assert.equal(normalizeWorldName('   '), '');
  assert.equal(normalizeWorldName('x'.repeat(80)).length, 40);
});

test('hasWorldNameConflict reserves starter and custom names case-insensitively', () => {
  const worlds = [...DEFAULT_WORLDS, customWorld];
  assert.equal(hasWorldNameConflict(worlds, 'Still Horizon'), true);
  assert.equal(hasWorldNameConflict(worlds, '  still   horizon '), true);
  assert.equal(hasWorldNameConflict(worlds, 'Cloud Sanctuary'), true);
  assert.equal(hasWorldNameConflict(worlds, 'Morning Harbor'), true);
  assert.equal(hasWorldNameConflict(worlds, '  morning   HARBOR '), true);

  // Renaming the same World to its own name (or case variant) is allowed via excludeId.
  assert.equal(hasWorldNameConflict(worlds, 'Morning Harbor', customWorld.id), false);
  assert.equal(hasWorldNameConflict(worlds, 'morning harbor', customWorld.id), false);
  // But renaming it onto another World's name still conflicts.
  assert.equal(hasWorldNameConflict(worlds, 'Still Horizon', customWorld.id), true);

  assert.equal(hasWorldNameConflict(worlds, 'Quiet Morning'), false);
  assert.equal(hasWorldNameConflict(worlds, ''), false);
  assert.equal(hasWorldNameConflict(worlds, '   '), false);
});

test('countCustomWorlds ignores starters and empty Worlds start with zero custom presets', () => {
  assert.equal(countCustomWorlds(createDefaultSettings().worlds), 0);
  assert.equal(countCustomWorlds(DEFAULT_WORLDS), 0);
  assert.equal(countCustomWorlds([...DEFAULT_WORLDS, customWorld]), 1);
  assert.equal(
    countCustomWorlds([
      ...DEFAULT_WORLDS,
      customWorld,
      { ...customWorld, id: 'world-2', name: 'Evening' }
    ]),
    2
  );
});
