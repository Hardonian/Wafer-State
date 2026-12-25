import { BUILDINGS, getLevelScale } from './buildings';
import { deserializeSave, serializeSave } from './save';
import type { PersistentProfile } from './save';
import type { BuildingType, GameState, GridTile, TileHealth } from './types';
import { GRID_COLS, GRID_ROWS } from './types';
import { NODE_ORDER, PROCESS_NODES } from './yieldPhysics';

export const GRID_CELLS = GRID_COLS * GRID_ROWS; // 48 contiguous cells
export const BINARY_MAGIC = [0x57, 0x46, 0x53, 0x31] as const; // 'WFS1'
export const BINARY_CODEC_VERSION = 1;

export const BUILDING_TYPE_TO_CODE: Record<BuildingType, number> = {
  litho_bay: 1,
  packaging_fab: 2,
  upw_plant: 3,
  cooling_tower: 4,
  power_substation: 5,
  cleanroom_hepa: 6,
  metrology_lab: 7,
  rd_lab: 8,
  talent_campus: 9,
  trade_embassy: 10,
};

export const CODE_TO_BUILDING_TYPE: (BuildingType | null)[] = [
  null,
  'litho_bay',
  'packaging_fab',
  'upw_plant',
  'cooling_tower',
  'power_substation',
  'cleanroom_hepa',
  'metrology_lab',
  'rd_lab',
  'talent_campus',
  'trade_embassy',
];

const PAD_TO_CODE: Record<GridTile['padBonus'], number> = {
  none: 0,
  geothermal_cool: 1,
  aquifer: 2,
  grid_trunk: 3,
  clean_foundation: 4,
};

// Precomputed flat LUTs indexed by building code (0..10) so the inner loop does zero object lookups
const LUT_POWER = new Float32Array(11);
const LUT_UPW = new Float32Array(11);
const LUT_THERMAL = new Float32Array(11);
const LUT_CLEANROOM = new Float32Array(11);
const LUT_METROLOGY = new Float32Array(11);
const LUT_WAFER = new Float32Array(11);
const LUT_PACKAGING = new Float32Array(11);
const LUT_RD = new Float32Array(11);
const LUT_TALENT = new Float32Array(11);
const LUT_TENSION_RELIEF = new Float32Array(11);
const LUT_UPKEEP = new Float32Array(11);
const LUT_SYNERGY_BITMASK = new Uint16Array(11);

for (let code = 1; code <= 10; code++) {
  const bType = CODE_TO_BUILDING_TYPE[code];
  if (!bType) continue;
  const d = BUILDINGS[bType];
  LUT_POWER[code] = d.powerMW;
  LUT_UPW[code] = d.upwML;
  LUT_THERMAL[code] = d.thermal;
  LUT_CLEANROOM[code] = d.cleanroomBoost;
  LUT_METROLOGY[code] = d.metrologyBoost;
  LUT_WAFER[code] = d.waferOutput;
  LUT_PACKAGING[code] = d.packagingOutput;
  LUT_RD[code] = d.rdOutput;
  LUT_TALENT[code] = d.talentBoost;
  LUT_TENSION_RELIEF[code] = d.tensionRelief;
  LUT_UPKEEP[code] = d.upkeepM;
  let mask = 0;
  for (const syn of d.adjacencySynergies) {
    mask |= 1 << BUILDING_TYPE_TO_CODE[syn];
  }
  LUT_SYNERGY_BITMASK[code] = mask;
}

/**
 * Contiguous zero-GC-churn typed-array campus buffer backing high-frequency
 * per-quarter physics and per-frame 3D telemetry.
 */
export interface PackedCampusBuffer {
  readonly backing: ArrayBuffer;
  readonly byteLength: number;
  readonly buildingType: Uint8Array; // 48 B
  readonly buildingLevel: Uint8Array; // 48 B
  readonly padBonus: Uint8Array; // 48 B
  readonly health: Uint8Array; // 48 B (0=optimal, 1=strained, 2=critical)
  readonly adjacencyBps: Uint16Array; // 96 B (0..3200 basis points)
  readonly dieBinsBps: Uint16Array; // 10 B ([flagship, pro, mainstream, budget, scrap])
  readonly powerDeltaMW: Float32Array; // 192 B
  readonly upwDeltaML: Float32Array; // 192 B
  readonly thermalDelta: Float32Array; // 192 B
  readonly conduitPulses: Float32Array; // 1024 B (64 conduits * 4 floats: x, y, t, speed)
}

export function createPackedCampusBuffer(): PackedCampusBuffer {
  // Single contiguous ArrayBuffer aligned cleanly to 4-byte boundaries (1904 bytes total)
  const totalBytes = 1904;
  const backing = new ArrayBuffer(totalBytes);
  return {
    backing,
    byteLength: totalBytes,
    buildingType: new Uint8Array(backing, 0, GRID_CELLS),
    buildingLevel: new Uint8Array(backing, 48, GRID_CELLS),
    padBonus: new Uint8Array(backing, 96, GRID_CELLS),
    health: new Uint8Array(backing, 144, GRID_CELLS),
    adjacencyBps: new Uint16Array(backing, 192, GRID_CELLS),
    dieBinsBps: new Uint16Array(backing, 288, 5),
    powerDeltaMW: new Float32Array(backing, 304, GRID_CELLS),
    upwDeltaML: new Float32Array(backing, 496, GRID_CELLS),
    thermalDelta: new Float32Array(backing, 688, GRID_CELLS),
    conduitPulses: new Float32Array(backing, 880, 64 * 4),
  };
}

// Reusable module-level scratch buffer for hot simulation ticks (zero allocation!)
export const SHARED_KERNEL_BUFFER = createPackedCampusBuffer();

export function packGridIntoBuffer(grid: GridTile[][], out: PackedCampusBuffer): void {
  const bTypes = out.buildingType;
  const bLevels = out.buildingLevel;
  const pads = out.padBonus;
  const health = out.health;
  const adj = out.adjacencyBps;

  for (let y = 0; y < GRID_ROWS; y++) {
    const row = grid[y];
    const rowOff = y * GRID_COLS;
    if (!row) {
      for (let x = 0; x < GRID_COLS; x++) {
        const idx = rowOff + x;
        bTypes[idx] = 0;
        bLevels[idx] = 0;
        pads[idx] = 0;
        health[idx] = 0;
        adj[idx] = 0;
      }
      continue;
    }
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = row[x];
      const idx = rowOff + x;
      health[idx] = 0;
      adj[idx] = 0;
      if (!tile) {
        bTypes[idx] = 0;
        bLevels[idx] = 0;
        pads[idx] = 0;
        continue;
      }
      pads[idx] = PAD_TO_CODE[tile.padBonus];
      const b = tile.building;
      if (b) {
        bTypes[idx] = BUILDING_TYPE_TO_CODE[b.type];
        bLevels[idx] = b.level;
      } else {
        bTypes[idx] = 0;
        bLevels[idx] = 0;
      }
    }
  }
}

export interface KernelEvalMultipliers {
  nodeOrder: number;
  basePowerSupplyMW: number;
  baseUpwSupplyML: number;
  baseCoolingCap: number;
  baseCleanroomScore: number;
  basePackagingCap: number;
  baseTalentSkill: number;
  baseRdPerQuarter: number;
  baseUpkeepM: number;
  powerSupplyMult: number;
  upwSupplyMult: number;
  coolingSupplyMult: number;
  packagingSupplyMult: number;
  waferOutputMult: number;
  upkeepMult: number;
}

export interface KernelEvalTotals {
  powerSupplyMW: number;
  powerDemandMW: number;
  upwSupplyML: number;
  upwDemandML: number;
  coolingCapacity: number;
  thermalLoad: number;
  packagingCapacity: number;
  cleanroomScore: number;
  metrologyCoverage: number;
  talentSkill: number;
  waferStarts: number;
  rdPerQuarter: number;
  upkeepM: number;
  tensionRelief: number;
  adjacencyYieldSum: number;
  lithoCount: number;
}

/**
 * Zero-allocation contiguous typed-array inner physics loop.
 * Computes exact parity totals for adjacency, local chiller relief, power, UPW, thermal,
 * cleanroom, metrology, wafer starts, packaging, R&D, and upkeep across all 48 tiles.
 */
export function evaluatePackedCampusKernel(
  buf: PackedCampusBuffer,
  m: KernelEvalMultipliers,
): KernelEvalTotals {
  const nodeTier = NODE_ORDER[m.nodeOrder] ?? '28nm';
  const node = PROCESS_NODES[nodeTier];
  const types = buf.buildingType;
  const levels = buf.buildingLevel;
  const pads = buf.padBonus;

  let powerSupplyMW = m.basePowerSupplyMW;
  let powerDemandMW = 0;
  let upwSupplyML = m.baseUpwSupplyML;
  let upwDemandML = 0;
  let coolingCapacity = m.baseCoolingCap;
  let thermalLoad = 0;
  let packagingCapacity = m.basePackagingCap;
  let cleanroomScore = m.baseCleanroomScore;
  let metrologyCoverage = 0;
  let talentSkill = m.baseTalentSkill;
  let waferStarts = 0;
  let rdPerQuarter = m.baseRdPerQuarter;
  let upkeepM = m.baseUpkeepM;
  let tensionRelief = 0;
  let adjacencyYieldSum = 0;
  let lithoCount = 0;

  for (let idx = 0; idx < GRID_CELLS; idx++) {
    const code = types[idx]!;
    if (code === 0) {
      buf.powerDeltaMW[idx] = 0;
      buf.upwDeltaML[idx] = 0;
      buf.thermalDelta[idx] = 0;
      continue;
    }

    const lv = (levels[idx] || 1) as 1 | 2 | 3;
    const scale = getLevelScale(lv);
    const x = idx % GRID_COLS;
    const y = (idx - x) / GRID_COLS;
    const synMask = LUT_SYNERGY_BITMASK[code]!;

    // Count orthogonal synergy matches, adjacent cooling towers & uncooled hot neighbors without allocating arrays
    let synMatches = 0;
    let coolNeighbors = 0;
    let hotNeighbors = 0;
    if (x > 0) {
      const nb = types[idx - 1]!;
      if (nb !== 0) {
        if ((synMask & (1 << nb)) !== 0) synMatches++;
        if (nb === 4) coolNeighbors++;
        else if (nb === 1 || nb === 2) hotNeighbors++;
      }
    }
    if (x < GRID_COLS - 1) {
      const nb = types[idx + 1]!;
      if (nb !== 0) {
        if ((synMask & (1 << nb)) !== 0) synMatches++;
        if (nb === 4) coolNeighbors++;
        else if (nb === 1 || nb === 2) hotNeighbors++;
      }
    }
    if (y > 0) {
      const nb = types[idx - GRID_COLS]!;
      if (nb !== 0) {
        if ((synMask & (1 << nb)) !== 0) synMatches++;
        if (nb === 4) coolNeighbors++;
        else if (nb === 1 || nb === 2) hotNeighbors++;
      }
    }
    if (y < GRID_ROWS - 1) {
      const nb = types[idx + GRID_COLS]!;
      if (nb !== 0) {
        if ((synMask & (1 << nb)) !== 0) synMatches++;
        if (nb === 4) coolNeighbors++;
        else if (nb === 1 || nb === 2) hotNeighbors++;
      }
    }

    const pad = pads[idx]!;
    const padMatch =
      (code === 3 && pad === 2) ||
      (code === 4 && pad === 1) ||
      (code === 5 && pad === 3) ||
      ((code === 1 || code === 6) && pad === 4);

    const adjBonus = Math.min(0.32, synMatches * 0.08 + (padMatch ? 0.12 : 0));
    const adjRounded = Math.round(adjBonus * 100) / 100;
    buf.adjacencyBps[idx] = Math.round(adjRounded * 10000);

    // Power
    const pBase = LUT_POWER[code]!;
    if (pBase > 0) {
      const pVal = pBase * scale * (1 + adjBonus) * m.powerSupplyMult;
      powerSupplyMW += pVal;
      buf.powerDeltaMW[idx] = pVal;
    } else if (pBase < 0) {
      const nf = code === 1 ? node.powerScale : 1;
      const pDraw = -pBase * scale * nf;
      powerDemandMW += pDraw;
      buf.powerDeltaMW[idx] = -pDraw;
    } else {
      buf.powerDeltaMW[idx] = 0;
    }

    // UPW
    const uBase = LUT_UPW[code]!;
    if (uBase > 0) {
      const uVal = uBase * scale * (1 + adjBonus) * m.upwSupplyMult;
      upwSupplyML += uVal;
      buf.upwDeltaML[idx] = uVal;
    } else if (uBase < 0) {
      const nf = code === 1 ? node.upwScale : 1;
      const uDraw = -uBase * scale * nf;
      upwDemandML += uDraw;
      buf.upwDeltaML[idx] = -uDraw;
    } else {
      buf.upwDeltaML[idx] = 0;
    }

    // Thermal
    const tBase = LUT_THERMAL[code]!;
    if (tBase > 0) {
      const tVal = tBase * scale * (1 + adjBonus) * m.coolingSupplyMult;
      coolingCapacity += tVal;
      buf.thermalDelta[idx] = tVal;
    } else if (tBase < 0) {
      const nf = code === 1 ? node.thermalScale : 1;
      const uncooledBleed = coolNeighbors === 0 ? hotNeighbors * 0.08 : hotNeighbors * 0.02;
      const localThermalFactor = Math.max(0.7, 1 - coolNeighbors * 0.12 + uncooledBleed);
      const tDraw = -tBase * scale * nf * localThermalFactor;
      thermalLoad += tDraw;
      buf.thermalDelta[idx] = -tDraw;
    } else {
      buf.thermalDelta[idx] = 0;
    }

    if (LUT_CLEANROOM[code]! > 0) cleanroomScore += LUT_CLEANROOM[code]! * scale * (1 + adjBonus * 0.5);
    if (LUT_METROLOGY[code]! > 0) metrologyCoverage += LUT_METROLOGY[code]! * scale * (1 + adjBonus * 0.5);
    if (LUT_TALENT[code]! > 0) talentSkill += LUT_TALENT[code]! * scale * (1 + adjBonus * 0.4);
    if (LUT_WAFER[code]! > 0) {
      lithoCount++;
      waferStarts += LUT_WAFER[code]! * scale * (1 + adjBonus * 0.65) * m.waferOutputMult;
      adjacencyYieldSum += adjBonus;
    }
    if (LUT_PACKAGING[code]! > 0) {
      packagingCapacity += LUT_PACKAGING[code]! * scale * (1 + adjBonus * 0.65) * m.packagingSupplyMult;
    }
    if (LUT_RD[code]! > 0) rdPerQuarter += LUT_RD[code]! * scale * (1 + adjBonus * 0.5);
    if (LUT_TENSION_RELIEF[code]! > 0) tensionRelief += LUT_TENSION_RELIEF[code]! * scale * (1 + adjBonus * 0.4);

    upkeepM += LUT_UPKEEP[code]! * (1 + (lv - 1) * 0.52) * m.upkeepMult;
  }

  return {
    powerSupplyMW,
    powerDemandMW,
    upwSupplyML,
    upwDemandML,
    coolingCapacity,
    thermalLoad,
    packagingCapacity,
    cleanroomScore,
    metrologyCoverage,
    talentSkill,
    waferStarts,
    rdPerQuarter,
    upkeepM,
    tensionRelief,
    adjacencyYieldSum,
    lithoCount,
  };
}

export function stampKernelTileHealth(
  buf: PackedCampusBuffer,
  powerRatio: number,
  upwRatio: number,
  thermalRatio: number,
  packagingRatio: number,
  cleanroomScore: number,
  targetCleanroom: number,
): void {
  const types = buf.buildingType;
  for (let idx = 0; idx < GRID_CELLS; idx++) {
    const code = types[idx]!;
    if (code === 0) {
      buf.health[idx] = 0;
      continue;
    }
    if (powerRatio < 0.95 && code !== 5) {
      buf.health[idx] = 2;
    } else if (upwRatio < 0.92 && (code === 1 || code === 4 || code === 2)) {
      buf.health[idx] = 2;
    } else if (thermalRatio < 0.95 && (code === 1 || code === 5 || code === 2)) {
      buf.health[idx] = thermalRatio < 0.8 ? 2 : 1;
    } else if (code === 2 && packagingRatio < 0.91) {
      buf.health[idx] = 1;
    } else if (code === 1 && cleanroomScore < targetCleanroom - 8) {
      buf.health[idx] = 1;
    } else {
      buf.health[idx] = 0;
    }
  }
}

export function healthCodeToLabel(code: number): TileHealth {
  return code === 2 ? 'critical' : code === 1 ? 'strained' : 'optimal';
}

/* ==================== IEEE 802.3 CRC32 & VERSIONED BINARY SNAPSHOT CODEC ==================== */

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32(bytes: Uint8Array, length = bytes.length): number {
  let crc = 0xffffffff;
  for (let i = 0; i < length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const b1 = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const tri = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(tri >>> 18) & 63];
    out += B64_CHARS[(tri >>> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(tri >>> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[tri & 63] : '=';
  }
  return out;
}

export function base64ToBytes(b64: string): Uint8Array | null {
  const clean = b64.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 4 !== 0) return null;
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLen = (clean.length / 4) * 3 - pad;
  const out = new Uint8Array(byteLen);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_CHARS.indexOf(clean[i]!);
    const c1 = B64_CHARS.indexOf(clean[i + 1]!);
    const c2 = clean[i + 2] === '=' ? 0 : B64_CHARS.indexOf(clean[i + 2]!);
    const c3 = clean[i + 3] === '=' ? 0 : B64_CHARS.indexOf(clean[i + 3]!);
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return null;
    const tri = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (p < byteLen) out[p++] = (tri >>> 16) & 0xff;
    if (p < byteLen) out[p++] = (tri >>> 8) & 0xff;
    if (p < byteLen) out[p++] = tri & 0xff;
  }
  return out;
}

/**
 * Encodes full state + packed 48-tile typed-array header into a versioned binary
 * snapshot with magic header 'WFS1' and trailing IEEE CRC32 integrity checksum.
 */
export function encodeBinarySnapshot(
  state: GameState,
  profile: PersistentProfile,
): Uint8Array {
  const jsonText = serializeSave(state, profile);
  const payloadBytes = new TextEncoder().encode(jsonText);
  const headerBytes = 40;
  const packedGridBytes = GRID_CELLS * 2; // buildingType[48] + buildingLevel[48]
  const totalBytes = headerBytes + packedGridBytes + payloadBytes.length + 4;

  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);

  // Magic 'WFS1' + version + flags
  out[0] = BINARY_MAGIC[0];
  out[1] = BINARY_MAGIC[1];
  out[2] = BINARY_MAGIC[2];
  out[3] = BINARY_MAGIC[3];
  out[4] = BINARY_CODEC_VERSION;
  out[5] = (state.endlessMode ? 1 : 0) | ((NODE_ORDER.indexOf(state.activeNode) & 0x0f) << 1);

  view.setUint32(6, state.seed >>> 0, true);
  view.setUint32(10, state.rngState >>> 0, true);
  view.setUint16(14, Math.max(0, Math.min(65535, state.quarter)), true);
  view.setFloat32(16, state.cashM, true);
  view.setFloat32(20, state.rdPoints, true);
  view.setFloat32(24, state.tension, true);
  view.setFloat32(28, state.marketShare, true);
  view.setFloat32(32, state.auditHeat, true);
  view.setUint32(36, payloadBytes.length >>> 0, true);

  // Contiguous packed 48-cell grid
  packGridIntoBuffer(state.grid, SHARED_KERNEL_BUFFER);
  out.set(SHARED_KERNEL_BUFFER.buildingType, headerBytes);
  out.set(SHARED_KERNEL_BUFFER.buildingLevel, headerBytes + GRID_CELLS);

  // Extended JSON payload
  out.set(payloadBytes, headerBytes + packedGridBytes);

  // Trailing CRC32 checksum over entire buffer prior to final 4 bytes
  const checksum = crc32(out, totalBytes - 4);
  view.setUint32(totalBytes - 4, checksum, true);
  return out;
}

export function decodeBinarySnapshot(
  bytes: Uint8Array,
):
  | { ok: true; state: GameState; profile: PersistentProfile; checksumHex: string; headerQuarter: number }
  | { ok: false; error: string } {
  const minBytes = 40 + GRID_CELLS * 2 + 4;
  if (bytes.length < minBytes) {
    return { ok: false, error: 'Binary replay truncated (too short).' };
  }
  if (
    bytes[0] !== BINARY_MAGIC[0] ||
    bytes[1] !== BINARY_MAGIC[1] ||
    bytes[2] !== BINARY_MAGIC[2] ||
    bytes[3] !== BINARY_MAGIC[3]
  ) {
    return { ok: false, error: 'Invalid binary magic header (expected WFS1).' };
  }

  const version = bytes[4]!;
  if (version < 1 || version > BINARY_CODEC_VERSION) {
    return { ok: false, error: `Unsupported binary codec v${version}.` };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const storedCrc = view.getUint32(bytes.length - 4, true);
  const computedCrc = crc32(bytes, bytes.length - 4);
  if (storedCrc !== computedCrc) {
    return {
      ok: false,
      error: `CRC32 checksum mismatch (expected ${storedCrc.toString(16)}, got ${computedCrc.toString(16)}) — file corrupted or tampered.`,
    };
  }

  const headerQuarter = view.getUint16(14, true);
  const payloadLen = view.getUint32(36, true);
  const payloadStart = 40 + GRID_CELLS * 2;
  if (payloadStart + payloadLen + 4 !== bytes.length) {
    return { ok: false, error: 'Binary payload length mismatch.' };
  }

  const jsonStr = new TextDecoder().decode(bytes.subarray(payloadStart, payloadStart + payloadLen));
  const res = deserializeSave(jsonStr);
  if (!res.ok) return { ok: false, error: res.error };

  return {
    ok: true,
    state: res.envelope.state,
    profile: res.envelope.profile,
    checksumHex: computedCrc.toString(16).padStart(8, '0'),
    headerQuarter,
  };
}

export function encodeBinaryBase64(state: GameState, profile: PersistentProfile): string {
  return `WFS1:${bytesToBase64(encodeBinarySnapshot(state, profile))}`;
}

export function decodeBinaryBase64(raw: string) {
  const trimmed = raw.trim();
  const payload = trimmed.startsWith('WFS1:') ? trimmed.slice(5) : trimmed;
  const bytes = base64ToBytes(payload);
  if (!bytes) return { ok: false as const, error: 'Malformed Base64 binary replay string.' };
  return decodeBinarySnapshot(bytes);
}
