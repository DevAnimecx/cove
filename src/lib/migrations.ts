import { createDefaultSettings } from './defaults.ts';
import { createInitialSmartMemory, upgradeSmartMemory } from './smart-engine.ts';
import type { CoveSettings, SearchEngine, SmartEngineMemory } from './types.ts';
import { sanitizeImportedSettings } from './validation.ts';

/**
 * Cove data migrations.
 *
 * Storage is untrusted and survives upgrades. Every persistent shape change
 * gets a sequential step here, with a pure unit test in tests/migrations.test.mjs.
 * Nothing in this module touches browser APIs or the network.
 */

export const SETTINGS_SCHEMA_VERSION = 11;
export const BACKUP_SCHEMA_VERSION = 8;
export const SMART_MEMORY_SCHEMA_VERSION = 4;

/** Oldest settings shape that can still be merged field-by-field. */
const MERGEABLE_SETTINGS_VERSION = 4;

export interface SettingsMigrationResult {
  settings: CoveSettings;
  fromVersion: number;
  toVersion: number;
  applied: string[];
  changed: boolean;
  /** True when legacy data was incompatible and local read-later was reset. */
  resetReadLater: boolean;
}

export interface SmartMemoryMigrationResult {
  memory: SmartEngineMemory;
  fromVersion: number;
  toVersion: number;
  applied: string[];
  changed: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item === undefined ? null : item)).join(',')}]`;
  }
  if (isRecord(value)) {
    const keys = Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

function mergeStoredEngines(rawEngines: unknown, defaults: SearchEngine[]): unknown {
  if (!Array.isArray(rawEngines)) return defaults;
  return rawEngines.map((engine) => {
    if (!isRecord(engine)) return engine;
    const match = defaults.find((candidate) => candidate.id === engine.id);
    return {
      ...engine,
      bang: engine.bang || match?.bang || `!${String(engine.id ?? '')}`,
      aliases: engine.aliases || match?.aliases || [],
      domain: engine.domain || match?.domain
    };
  });
}

function draftLegacySettings(raw: Record<string, unknown>, def: CoveSettings): Record<string, unknown> {
  // Versions before v4 have an incompatible shape. Preserve the safe, useful
  // identity fields only and rebuild everything else from current defaults.
  return {
    ...def,
    userName: typeof raw.userName === 'string' ? raw.userName : '',
    language: raw.language,
    theme: 'dark',
    preset: 'cobalt',
    clockStyle: raw.clockStyle,
    background: { ...def.background }
  };
}

function draftMergeableSettings(
  raw: Record<string, unknown>,
  fromVersion: number,
  def: CoveSettings
): Record<string, unknown> {
  const rawFocus = isRecord(raw.focus) ? raw.focus : {};
  const rawSoundMix = isRecord(rawFocus.soundMix) ? rawFocus.soundMix : {};
  const migrateToMidnightDark = fromVersion < 8;

  return {
    ...def,
    ...raw,
    version: SETTINGS_SCHEMA_VERSION,
    theme: migrateToMidnightDark ? 'dark' : raw.theme,
    preset: migrateToMidnightDark ? 'cobalt' : raw.preset,
    typography: { ...def.typography, ...(isRecord(raw.typography) ? raw.typography : {}) },
    background: migrateToMidnightDark
      ? { ...def.background }
      : { ...def.background, ...(isRecord(raw.background) ? raw.background : {}) },
    timeAware: { ...def.timeAware, ...(isRecord(raw.timeAware) ? raw.timeAware : {}) },
    smartEngine: { ...def.smartEngine, ...(isRecord(raw.smartEngine) ? raw.smartEngine : {}) },
    weather: { ...def.weather, ...(isRecord(raw.weather) ? raw.weather : {}) },
    focus: {
      ...def.focus,
      ...rawFocus,
      soundMix: { ...def.focus.soundMix, ...rawSoundMix },
      history: Array.isArray(rawFocus.history) ? rawFocus.history : []
    },
    reader: { ...def.reader, ...(isRecord(raw.reader) ? raw.reader : {}) },
    mind: { ...def.mind, ...(isRecord(raw.mind) ? raw.mind : {}) },
    searchEngines: mergeStoredEngines(raw.searchEngines, def.searchEngines)
  };
}

/**
 * Migrates any persisted settings value to the current schema.
 * The returned object is detached from the input.
 */
export function migrateStoredSettings(raw: unknown): SettingsMigrationResult {
  const def = createDefaultSettings();

  if (raw === null || raw === undefined) {
    return {
      settings: def,
      fromVersion: SETTINGS_SCHEMA_VERSION,
      toVersion: SETTINGS_SCHEMA_VERSION,
      applied: [],
      changed: false,
      resetReadLater: false
    };
  }

  if (!isRecord(raw)) {
    return {
      settings: def,
      fromVersion: 0,
      toVersion: SETTINGS_SCHEMA_VERSION,
      applied: ['reset-invalid-settings'],
      changed: true,
      resetReadLater: false
    };
  }

  const fromVersion = typeof raw.version === 'number' && Number.isFinite(raw.version)
    ? Math.trunc(raw.version)
    : 0;
  const applied: string[] = [];
  let candidate: Record<string, unknown>;
  let resetReadLater = false;

  if (fromVersion >= MERGEABLE_SETTINGS_VERSION) {
    candidate = draftMergeableSettings(raw, fromVersion, def);
    if (fromVersion < 8) {
      applied.push('v8-midnight-cobalt');
    }
    if (fromVersion < 9) {
      applied.push('v9-stillwater-rooms');
    }
    if (fromVersion < 10) {
      applied.push('v10-studio-worlds');
    }
    if (fromVersion < 11) {
      applied.push('v11-reader-mind-focus-review');
    }
  } else {
    candidate = draftLegacySettings(raw, def);
    applied.push('legacy-settings-reset-v8');
    applied.push('v9-stillwater-rooms');
    applied.push('v10-studio-worlds');
    applied.push('v11-reader-mind-focus-review');
    resetReadLater = true;
  }

  let settings = sanitizeImportedSettings(candidate, def);
  settings.version = SETTINGS_SCHEMA_VERSION;

  if (settings.layoutMode === 'minimal') {
    settings.layoutMode = 'ambient';
    applied.push('minimal-to-ambient');
  }

  const changed = canonicalJson(raw) !== canonicalJson(settings);
  return {
    settings,
    fromVersion,
    toVersion: SETTINGS_SCHEMA_VERSION,
    applied,
    changed,
    resetReadLater
  };
}

/**
 * Migrates persisted Smart Engine memory. Any object with a numeric
 * totalSignals keeps its learned data; everything else resets honestly to zero.
 */
export function migrateSmartMemory(
  raw: unknown,
  now = Date.now()
): SmartMemoryMigrationResult {
  const initial = createInitialSmartMemory(now);
  if (raw === null || raw === undefined) {
    return {
      memory: initial,
      fromVersion: SMART_MEMORY_SCHEMA_VERSION,
      toVersion: SMART_MEMORY_SCHEMA_VERSION,
      applied: [],
      changed: false
    };
  }
  if (!isRecord(raw) || typeof raw.totalSignals !== 'number' || !Number.isFinite(raw.totalSignals)) {
    return {
      memory: initial,
      fromVersion: 0,
      toVersion: SMART_MEMORY_SCHEMA_VERSION,
      applied: ['reset-invalid-smart-memory'],
      changed: true
    };
  }

  const fromVersion = typeof raw.version === 'number' && Number.isFinite(raw.version)
    ? Math.trunc(raw.version)
    : 0;
  const memory = upgradeSmartMemory(raw as Partial<SmartEngineMemory>);
  const applied = fromVersion < SMART_MEMORY_SCHEMA_VERSION
    ? [`smart-memory-v${fromVersion}-to-v${SMART_MEMORY_SCHEMA_VERSION}`]
    : [];
  return {
    memory,
    fromVersion,
    toVersion: SMART_MEMORY_SCHEMA_VERSION,
    applied,
    changed: canonicalJson(raw) !== canonicalJson(memory)
  };
}
