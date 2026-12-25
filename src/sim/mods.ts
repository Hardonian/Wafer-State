import type { FabipediaEntry } from '../data/fabipedia';
import type { RivalDoctrine } from './rivalAI';
import type { DifficultyId, NodeTier, RegionId } from './types';

export interface CustomModPack {
  packVersion: 1;
  id: string;
  name: string;
  author: string;
  description: string;
  scenario?: {
    regionId: RegionId;
    difficulty: DifficultyId;
    seedCode: string;
    startingCashM: number;
    startingTension: number;
    startingNode: NodeTier;
    quartersLimit: number;
  };
  rivalDoctrines?: Record<string, RivalDoctrine>;
  customFabipedia?: FabipediaEntry[];
}

const VALID_REGIONS = new Set<string>([
  'pacific-island',
  'desert-subsidy',
  'northern-hydro',
  'atlantic-corridor',
  'alpine-quantum',
  'lunar-ridge',
]);
const VALID_DIFFS = new Set<string>(['cozy', 'standard', 'mogul']);
const VALID_NODES = new Set<string>([
  '28nm',
  '14nm',
  '7nm',
  '5nm',
  '3nm',
  '2nm',
  '1.4nm',
  '1.0nm',
  '0.7nm',
]);
const VALID_DOCTRINES = new Set<string>([
  'Leading-Edge Pursuer',
  'Cost Leader',
  'Vertical Monopolist',
  'Patent Litigant',
  'Defense Hawk',
  'Aggressive Acquirer',
]);

const UNSAFE_PATTERN = /(https?:\/\/|<script|javascript:|eval\s*\(|Function\s*\()/i;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function hasForbiddenObjectKeys(value: unknown, depth = 0): boolean {
  if (depth > 16) return true;
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenObjectKeys(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) return true;
    if (hasForbiddenObjectKeys((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function hasUnsafeString(value: unknown, depth = 0): boolean {
  if (depth > 8) return true;
  if (typeof value === 'string') return UNSAFE_PATTERN.test(value);
  if (Array.isArray(value)) return value.some((v) => hasUnsafeString(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.values(value).some((v) => hasUnsafeString(v, depth + 1));
  }
  return false;
}

/**
 * Pure sandboxed runtime validator for custom JSON mod & scenario packs.
 * Rejects external URLs, scripts/eval patterns, invalid enums, and out-of-bounds numbers.
 */
export function validateModPackJson(
  rawJson: string,
): { ok: true; pack: CustomModPack } | { ok: false; errors: string[] } {
  if (rawJson.length > 200_000) {
    return { ok: false, errors: ['Mod pack exceeds 200 KB safety limit.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errors: ['Invalid JSON syntax.'] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['Mod pack root must be a JSON object.'] };
  }

  if (hasForbiddenObjectKeys(parsed)) {
    return {
      ok: false,
      errors: ['Blocked unsafe prototype-pollution key (__proto__, constructor, or prototype).'],
    };
  }

  if (hasUnsafeString(parsed)) {
    return {
      ok: false,
      errors: ['Blocked unsafe content: external URLs, <script> tags, and executable code are strictly disallowed in mod packs.'],
    };
  }

  const obj = parsed as Record<string, unknown>;
  const errors: string[] = [];

  if (obj.packVersion !== 1) errors.push('packVersion must equal 1.');
  if (typeof obj.id !== 'string' || !/^[a-z0-9_-]{3,40}$/i.test(obj.id)) {
    errors.push('id must be 3-40 alphanumeric/dash/underscore characters.');
  }
  if (typeof obj.name !== 'string' || obj.name.trim().length < 3 || obj.name.length > 64) {
    errors.push('name must be 3-64 characters.');
  }
  if (typeof obj.author !== 'string' || obj.author.trim().length < 2 || obj.author.length > 48) {
    errors.push('author must be 2-48 characters.');
  }
  if (typeof obj.description !== 'string' || obj.description.length > 280) {
    errors.push('description must be a string up to 280 characters.');
  }

  let scenario: CustomModPack['scenario'] | undefined;
  if (obj.scenario !== undefined) {
    if (!obj.scenario || typeof obj.scenario !== 'object') {
      errors.push('scenario must be an object.');
    } else {
      const sc = obj.scenario as Record<string, unknown>;
      if (typeof sc.regionId !== 'string' || !VALID_REGIONS.has(sc.regionId)) {
        errors.push('scenario.regionId must be a valid founding corridor.');
      }
      if (typeof sc.difficulty !== 'string' || !VALID_DIFFS.has(sc.difficulty)) {
        errors.push('scenario.difficulty must be cozy, standard, or mogul.');
      }
      if (typeof sc.startingNode !== 'string' || !VALID_NODES.has(sc.startingNode)) {
        errors.push('scenario.startingNode must be a valid node (28nm..1.4nm).');
      }
      if (typeof sc.startingCashM !== 'number' || !Number.isFinite(sc.startingCashM) || sc.startingCashM < 80 || sc.startingCashM > 2000) {
        errors.push('scenario.startingCashM must be between 80 and 2000.');
      }
      if (typeof sc.startingTension !== 'number' || !Number.isFinite(sc.startingTension) || sc.startingTension < 0 || sc.startingTension > 85) {
        errors.push('scenario.startingTension must be between 0 and 85.');
      }
      if (typeof sc.quartersLimit !== 'number' || !Number.isFinite(sc.quartersLimit) || sc.quartersLimit < 8 || sc.quartersLimit > 60) {
        errors.push('scenario.quartersLimit must be between 8 and 60.');
      }
      if (typeof sc.seedCode !== 'string' || sc.seedCode.trim().length < 3 || sc.seedCode.length > 24) {
        errors.push('scenario.seedCode must be 3-24 characters.');
      }
      if (errors.length === 0) {
        scenario = {
          regionId: sc.regionId as RegionId,
          difficulty: sc.difficulty as DifficultyId,
          seedCode: (sc.seedCode as string).trim().toUpperCase(),
          startingCashM: Math.round(sc.startingCashM as number),
          startingTension: Math.round(sc.startingTension as number),
          startingNode: sc.startingNode as NodeTier,
          quartersLimit: Math.round(sc.quartersLimit as number),
        };
      }
    }
  }

  let rivalDoctrines: Record<string, RivalDoctrine> | undefined;
  if (obj.rivalDoctrines !== undefined) {
    if (!obj.rivalDoctrines || typeof obj.rivalDoctrines !== 'object' || Array.isArray(obj.rivalDoctrines)) {
      errors.push('rivalDoctrines must be an object mapping corpId -> Doctrine.');
    } else {
      rivalDoctrines = {};
      for (const [k, v] of Object.entries(obj.rivalDoctrines as Record<string, unknown>)) {
        if (typeof v !== 'string' || !VALID_DOCTRINES.has(v)) {
          errors.push(`Invalid doctrine "${String(v)}" for ${k}.`);
        } else {
          rivalDoctrines[k] = v as RivalDoctrine;
        }
      }
    }
  }

  let customFabipedia: FabipediaEntry[] | undefined;
  if (obj.customFabipedia !== undefined) {
    if (!Array.isArray(obj.customFabipedia) || obj.customFabipedia.length > 16) {
      errors.push('customFabipedia must be an array of at most 16 entries.');
    } else {
      customFabipedia = [];
      for (const item of obj.customFabipedia) {
        if (!item || typeof item !== 'object') {
          errors.push('Each customFabipedia entry must be an object.');
          continue;
        }
        const e = item as Record<string, unknown>;
        if (
          typeof e.id !== 'string' ||
          typeof e.title !== 'string' ||
          typeof e.nickname !== 'string' ||
          typeof e.analogy !== 'string' ||
          typeof e.howItWorks !== 'string' ||
          typeof e.gameRule !== 'string' ||
          typeof e.didYouKnow !== 'string'
        ) {
          errors.push('customFabipedia entries require id, title, nickname, analogy, howItWorks, gameRule, didYouKnow.');
        } else {
          customFabipedia.push({
            id: e.id.slice(0, 48),
            tab: 'silicon_supply',
            title: e.title.slice(0, 72),
            nickname: e.nickname.slice(0, 48),
            analogy: e.analogy.slice(0, 320),
            howItWorks: e.howItWorks.slice(0, 420),
            gameRule: e.gameRule.slice(0, 320),
            didYouKnow: e.didYouKnow.slice(0, 320),
          });
        }
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    pack: {
      packVersion: 1,
      id: obj.id as string,
      name: (obj.name as string).trim(),
      author: (obj.author as string).trim(),
      description: obj.description as string,
      scenario,
      rivalDoctrines,
      customFabipedia,
    },
  };
}

export const BUILTIN_EXAMPLE_MOD_PACK: CustomModPack = {
  packVersion: 1,
  id: 'arctic_ai_supercycle',
  name: 'Arctic AI Supercycle',
  author: 'Wafer State Studio',
  description:
    'Start in the Northern Hydro Grid at 7nm with aggressive Cost Leader and Leading-Edge Pursuer rivals racing through an AI surge.',
  scenario: {
    regionId: 'northern-hydro',
    difficulty: 'standard',
    seedCode: 'MOD-ARCTIC-AI',
    startingCashM: 310,
    startingTension: 22,
    startingNode: '7nm',
    quartersLimit: 24,
  },
  rivalDoctrines: {
    formosa_foundry: 'Leading-Edge Pursuer',
    kestrel_silicon: 'Cost Leader',
    byteforge_fab: 'Aggressive Acquirer',
    vanguard_litho: 'Vertical Monopolist',
  },
  customFabipedia: [
    {
      id: 'mod_arctic_free_cooling',
      tab: 'silicon_supply',
      title: 'Arctic Free-Air Economizers',
      nickname: 'Nature’s Mega Fan',
      analogy:
        'Cracking open a winter window instead of running an air conditioner—sub-zero outside air chills giant server and fab water loops almost for free.',
      howItWorks:
        'Sub-arctic fabs route warm process water through outdoor air-to-liquid heat exchangers, slashing chiller compressor electricity by 35–50% for most of the year.',
      gameRule:
        'In the Arctic AI Supercycle mod scenario, starting in Northern Hydro at 7nm lets you channel extra cash into GPU SKUs and rival M&A.',
      didYouKnow:
        'Waste heat from modern Nordic semiconductor and datacenter campuses is increasingly piped into municipal district heating networks to warm nearby homes.',
    },
  ],
};
