import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ALL_SCENARIOS } from '../../data/campaigns';
import { FABIPEDIA_ENTRIES } from '../../data/fabipedia';
import { LOCALES, auditLocaleCompleteness } from '../../i18n';
import { disposeObject3D } from '../../render3d/Campus3D';
import { createBuildingMesh3D, createConduitTubeMesh } from '../../render3d/fabScene3D';
import {
  BUILDING_LIST,
  GAME_EVENTS,
  REGION_LIST,
  STORAGE_KEY_BACKUP,
  STORAGE_KEY_SAVE,
  TECH_TREE,
  type StorageLike,
  advanceQuarter,
  createDefaultProfile,
  createInitialState,
  loadBackupFromStorage,
  loadSaveFromStorage,
  saveToStorage,
} from '../index';

const FORBIDDEN_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'TSMC', regex: /\bTSMC\b/i },
  { label: 'ASML', regex: /\bASML\b/i },
  { label: 'NVIDIA', regex: /\bNVIDIA\b/i },
  { label: 'Intel Corp', regex: /(?<!Counter-|Rival |Cyber )\bIntel\b/ },
  { label: 'AMD', regex: /\bAMD\b/ },
  { label: 'Samsung', regex: /\bSamsung\b/i },
  { label: 'Qualcomm', regex: /\bQualcomm\b/i },
  { label: 'Apple Inc/Silicon', regex: /\bApple\s+(Inc|Silicon|M[1-9]|iPhone|Mac)\b/i },
  { label: 'Lockheed Martin', regex: /\bLockheed\b/i },
  { label: 'SpaceX', regex: /\bSpaceX\b/i },
  { label: 'Raytheon', regex: /\bRaytheon\b/i },
  { label: 'Boeing', regex: /\bBoeing\b/i },
  { label: 'GlobalFoundries', regex: /\bGlobalFoundries\b/i },
  { label: 'SK Hynix', regex: /\bSK\s*Hynix\b/i },
  { label: 'Micron Tech', regex: /\bMicron\s+Tech/i },
  { label: 'SMIC', regex: /\bSMIC\b/ },
  { label: 'Broadcom', regex: /\bBroadcom\b/i },
  { label: 'CoWoS trademark', regex: /\bCoWoS\b/i },
  { label: 'CUDA trademark', regex: /\bCUDA\b/ },
  { label: 'GeForce trademark', regex: /\bGeForce\b/i },
  { label: 'Ryzen/Xeon/Snapdragon', regex: /\b(Ryzen|Xeon|Snapdragon)\b/i },
  { label: 'Lorem ipsum placeholder', regex: /\bLorem\s+ipsum\b/i },
  { label: 'Unfinished TODO/FIXME', regex: /\b(TODO|FIXME)\b/ },
  { label: 'External HTTP(S) runtime URL', regex: /https?:\/\/(?!localhost)/i },
];

describe('Milestone 8: IP/Trademark Audit, i18n Parity, Backup Recovery & 3D Leak Audit', () => {
  it('guarantees zero real-world trademarks, placeholder text, or external URLs across all player-facing data & i18n', () => {
    const sampleState = createInitialState({ regionId: 'pacific-island', seed: 8080 });
    const corpus: { source: string; text: string }[] = [
      ...FABIPEDIA_ENTRIES.map((e) => ({ source: `fabipedia:${e.id}`, text: JSON.stringify(e) })),
      ...ALL_SCENARIOS.map((sc) => ({ source: `campaign:${sc.id}`, text: JSON.stringify(sc) })),
      ...REGION_LIST.map((r) => ({ source: `region:${r.id}`, text: JSON.stringify(r) })),
      ...BUILDING_LIST.map((b) => ({ source: `building:${b.type}`, text: JSON.stringify(b) })),
      ...TECH_TREE.map((t) => ({ source: `tech:${t.id}`, text: JSON.stringify(t) })),
      ...GAME_EVENTS.map((ev) => ({ source: `event:${ev.id}`, text: JSON.stringify(ev) })),
      ...sampleState.corps.map((c) => ({ source: `corp:${c.id}`, text: JSON.stringify(c) })),
      ...sampleState.characters.map((ch) => ({ source: `character:${ch.id}`, text: JSON.stringify(ch) })),
      ...sampleState.scientists.map((sc) => ({ source: `scientist:${sc.id}`, text: JSON.stringify(sc) })),
      ...sampleState.supplyChain.map((m) => ({ source: `supply:${m.id}`, text: JSON.stringify(m) })),
      ...Object.entries(LOCALES).map(([loc, dict]) => ({
        source: `i18n:${loc}`,
        text: Object.values(dict).join(' '),
      })),
    ];

    const violations: string[] = [];
    for (const item of corpus) {
      for (const pat of FORBIDDEN_PATTERNS) {
        if (pat.regex.test(item.text)) {
          violations.push(`${item.source} matched ${pat.label}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('verifies 100% i18n key coverage across HUD, modals, advisor, Campaign Acts, and all 72 Fabipedia entries', () => {
    const audit = auditLocaleCompleteness();
    expect(audit.ok).toBe(true);
    expect(audit.missingContentKeys).toEqual([]);
    expect(audit.missingByLocale.en).toEqual([]);
    expect(audit.missingByLocale.es).toEqual([]);
    expect(audit.missingByLocale.ja).toEqual([]);
    expect(audit.missingByLocale.zh).toEqual([]);
    expect(audit.keyCount).toBeGreaterThanOrEqual(120);
  });

  it('recovers seamlessly from a corrupted primary save using the rolling pre-crisis / yearly auto-backup slot', () => {
    const map = new Map<string, string>();
    const memStorage: StorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    };

    let s = createInitialState({ regionId: 'atlantic-corridor', seedCode: 'BACKUP-TEST-1' });
    let prof = saveToStorage(memStorage, s, createDefaultProfile());
    // Advance to Quarter 5 (year boundary) so rolling auto-backup updates
    for (let i = 0; i < 4; i++) {
      if (s.pendingEvent) s = { ...s, pendingEvent: null };
      s = advanceQuarter(s);
      prof = saveToStorage(memStorage, s, prof);
    }

    expect(map.has(STORAGE_KEY_BACKUP)).toBe(true);
    const backup = loadBackupFromStorage(memStorage);
    expect(backup).not.toBeNull();
    expect(backup?.state.quarter).toBe(5);

    // Corrupt primary save slot with malformed JSON
    memStorage.setItem(STORAGE_KEY_SAVE, '{corrupted_json!!!');

    // Primary loader must automatically recover from rolling auto-backup
    const recovered = loadSaveFromStorage(memStorage);
    expect(recovered).not.toBeNull();
    expect(recovered?.state.seedCode).toBe('BACKUP-TEST-1');
    expect(recovered?.state.quarter).toBe(5);
  });

  it('disposes 100% of procedural 3D geometries and materials across 10 consecutive New Game / Restart cycles (0 GPU leaks)', () => {
    for (let cycle = 0; cycle < 10; cycle++) {
      const root = new THREE.Group();
      const rig = { fans: [], lasers: [], crystals: [], dishes: [], wafers: [], halos: [] };

      for (const b of BUILDING_LIST) {
        const lv = ((cycle % 3) + 1) as 1 | 2 | 3;
        const mesh = createBuildingMesh3D(b.type, lv, cycle % 2 === 0 ? 'optimal' : 'strained', rig, cycle);
        root.add(mesh);
      }

      const tube = createConduitTubeMesh(
        [new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(2, 0.2, 0), new THREE.Vector3(2, 0.2, 2)],
        0.04,
        0x22d3ee,
        0.5,
      );
      root.add(tube);

      let expectedGeoms = 0;
      let expectedMats = 0;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          if (obj.geometry) expectedGeoms++;
          const m = obj.material;
          if (Array.isArray(m)) expectedMats += m.length;
          else if (m) expectedMats++;
        }
      });

      const disposed = disposeObject3D(root);
      root.clear();

      expect(expectedGeoms).toBeGreaterThan(40);
      expect(disposed.geometries).toBe(expectedGeoms);
      expect(disposed.materials).toBe(expectedMats);
      expect(root.children.length).toBe(0);
    }
  });
});
