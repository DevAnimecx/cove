import { CURATED_WALLPAPERS } from './defaults.ts';
import type {
  BackgroundConfig,
  ThemePreset,
  WorldBackground,
  WorldBackgroundType,
  WorldConfig
} from './types';

/**
 * Pure helpers for Studio Worlds: named local scene + optics presets.
 *
 * Worlds reference bundled wallpapers or CSS-only scenes. They never carry a
 * local upload blob, remote URL, or network flag, so an exported backup stays
 * portable and offline.
 */

export const WORLD_NAME_MAX = 40;

export function sceneForIndex(index: number): (typeof CURATED_WALLPAPERS)[number] {
  const length = CURATED_WALLPAPERS.length;
  const safe = ((Math.trunc(index) % length) + length) % length;
  return CURATED_WALLPAPERS[safe] || CURATED_WALLPAPERS[0];
}

export function worldSceneLabel(world: WorldConfig): string {
  const bg = world.background;
  if (bg.type === 'cloud') return 'Cloud Orb';
  if (bg.type === 'solid') return bg.solidColor;
  const scene = sceneForIndex(bg.curatedIndex);
  return bg.type === 'gradient' ? `${scene.label} gradient` : scene.label;
}

/** Trusted CSS swatch for a World card/chip; built only from bundled scenes or a hex colour. */
export function worldSwatch(world: WorldConfig): string {
  const bg = world.background;
  if (bg.type === 'solid') return bg.solidColor;
  if (bg.type === 'cloud') {
    return 'radial-gradient(circle at 35% 30%, #8fb8ff 0%, #315ed6 48%, #0b1734 100%)';
  }
  return sceneForIndex(bg.curatedIndex).css;
}

/**
 * Captures the current live backdrop as a World background, or null when the
 * live backdrop is a local upload (which stays in Gallery/IndexedDB and is not
 * embedded in a World). Curated wallpaper is captured as the bundled scene so a
 * World never opts into a remote image.
 */
export function worldBackgroundFromLive(background: BackgroundConfig): WorldBackground | null {
  if (background.type === 'local') return null;
  const type: WorldBackgroundType = background.type === 'curated' ? 'wallpaper' : background.type;
  return {
    type,
    solidColor: background.solidColor,
    gradientId: background.gradientId,
    curatedIndex: background.curatedIndex,
    fit: background.fit,
    dim: background.dim,
    blur: background.blur,
    brightness: background.brightness,
    contrast: background.contrast,
    vignette: background.vignette,
    autoBrightness: background.autoBrightness,
    chameleonAccent: background.chameleonAccent
  };
}

function nearlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.005;
}

/** True when the live backdrop, accent preset and optics already equal the World. */
export function worldMatchesLive(
  world: WorldConfig,
  background: BackgroundConfig,
  preset: ThemePreset
): boolean {
  const wb = world.background;
  return (
    preset === world.preset &&
    background.type === wb.type &&
    background.curatedIndex === wb.curatedIndex &&
    background.gradientId === wb.gradientId &&
    background.solidColor === wb.solidColor &&
    background.fit === wb.fit &&
    nearlyEqual(background.brightness, wb.brightness) &&
    nearlyEqual(background.contrast, wb.contrast) &&
    nearlyEqual(background.dim, wb.dim) &&
    nearlyEqual(background.blur, wb.blur) &&
    nearlyEqual(background.vignette, wb.vignette) &&
    background.autoBrightness === wb.autoBrightness &&
    background.chameleonAccent === wb.chameleonAccent
  );
}

export function countCustomWorlds(worlds: WorldConfig[]): number {
  return worlds.filter((world) => !world.builtIn).length;
}

export function normalizeWorldName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, ' ').slice(0, WORLD_NAME_MAX);
}

/** Custom World names must be unique (case-insensitive); starter names are reserved. */
export function hasWorldNameConflict(
  worlds: WorldConfig[],
  rawName: string,
  excludeId?: string
): boolean {
  const clean = normalizeWorldName(rawName).toLowerCase();
  if (!clean) return false;
  return worlds.some(
    (world) => world.id !== excludeId && world.name.trim().toLowerCase() === clean
  );
}
