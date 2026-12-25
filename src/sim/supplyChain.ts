import { applyContractEvalResult, evaluateSideContracts } from './contracts';
import { getMutatorModifiers } from './mutators';
import { nextRngStep } from './prng';
import type { GameState, RegionId } from './types';

export type MaterialId =
  | 'silicon_ingots'
  | 'noble_gases'
  | 'euv_photoresist'
  | 'quartz_crucibles'
  | 'rare_earths'
  | 'substrates'
  | 'hbm_stacks'
  | 'optics_mirrors';

export interface MaterialSupplier {
  id: string;
  name: string;
  regionId: RegionId;
  spotCostM: number;
  purityGrade: number; // 0.85..1.0 (higher = fewer defects!)
  leadTimeQuarters: number;
  disruptionRisk: number; // 0..0.35
}

export interface MaterialChannelState {
  id: MaterialId;
  name: string;
  nickname: string;
  suppliers: MaterialSupplier[];
  activeSupplierId: string;
  dualSourced: boolean;
  offtakeContractQuarters: number;
  verticalIntegrated: boolean;
  stockpileQuarters: number; // 0..6 quarters of buffer inventory
  disruptedQuarters: number;
  fabipediaId: string;
}

export function createInitialSupplyChain(): MaterialChannelState[] {
  return [
    {
      id: 'silicon_ingots',
      name: '300mm Silicon Ingots',
      nickname: 'Crystal Boules',
      suppliers: [
        { id: 'sup_ingot_pac', name: 'Kuroshio Crystals', regionId: 'pacific-island', spotCostM: 4.5, purityGrade: 0.99, leadTimeQuarters: 1, disruptionRisk: 0.08 },
        { id: 'sup_ingot_hyd', name: 'Fjord PolySilicon', regionId: 'northern-hydro', spotCostM: 4.0, purityGrade: 0.96, leadTimeQuarters: 2, disruptionRisk: 0.04 },
      ],
      activeSupplierId: 'sup_ingot_pac',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'm4_supply_chain',
    },
    {
      id: 'noble_gases',
      name: 'Ultra-Pure Neon & Noble Gases',
      nickname: 'Laser Breath',
      suppliers: [
        { id: 'sup_gas_nor', name: 'Nordic Minerals Gas', regionId: 'northern-hydro', spotCostM: 3.8, purityGrade: 0.98, leadTimeQuarters: 1, disruptionRisk: 0.1 },
        { id: 'sup_gas_atl', name: 'Vesper Air Separation', regionId: 'atlantic-corridor', spotCostM: 4.4, purityGrade: 0.99, leadTimeQuarters: 1, disruptionRisk: 0.05 },
      ],
      activeSupplierId: 'sup_gas_nor',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'event_supply_chokepoints',
    },
    {
      id: 'euv_photoresist',
      name: 'Extreme-UV Photoresists',
      nickname: 'Light Ink',
      suppliers: [
        { id: 'sup_res_pac', name: 'Sakura Polymer Labs', regionId: 'pacific-island', spotCostM: 5.5, purityGrade: 0.99, leadTimeQuarters: 1, disruptionRisk: 0.14 },
        { id: 'sup_res_atl', name: 'Rhine Photochem', regionId: 'atlantic-corridor', spotCostM: 5.2, purityGrade: 0.95, leadTimeQuarters: 2, disruptionRisk: 0.07 },
      ],
      activeSupplierId: 'sup_res_pac',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'event_cleanroom_control',
    },
    {
      id: 'quartz_crucibles',
      name: 'High-Purity Quartz Crucibles',
      nickname: 'Melting Bowls',
      suppliers: [
        { id: 'sup_qtz_des', name: 'Mesa Silica Works', regionId: 'desert-subsidy', spotCostM: 3.2, purityGrade: 0.97, leadTimeQuarters: 1, disruptionRisk: 0.07 },
        { id: 'sup_qtz_hyd', name: 'Boreal Quartz Co.', regionId: 'northern-hydro', spotCostM: 3.6, purityGrade: 0.99, leadTimeQuarters: 1, disruptionRisk: 0.05 },
      ],
      activeSupplierId: 'sup_qtz_des',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'm4_supply_chain',
    },
    {
      id: 'rare_earths',
      name: 'Rare-Earth Magnets & Minerals',
      nickname: 'Stage Magnets',
      suppliers: [
        { id: 'sup_re_pac', name: 'Strait Minerals Group', regionId: 'pacific-island', spotCostM: 3.4, purityGrade: 0.96, leadTimeQuarters: 1, disruptionRisk: 0.16 },
        { id: 'sup_re_des', name: 'Redrock Rare Refining', regionId: 'desert-subsidy', spotCostM: 4.1, purityGrade: 0.97, leadTimeQuarters: 2, disruptionRisk: 0.06 },
      ],
      activeSupplierId: 'sup_re_pac',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'event_supply_chokepoints',
    },
    {
      id: 'substrates',
      name: 'Glass & Organic Substrates',
      nickname: 'Chip Carriers',
      suppliers: [
        { id: 'sup_sub_pac', name: 'Formosa Substrate Tech', regionId: 'pacific-island', spotCostM: 4.2, purityGrade: 0.98, leadTimeQuarters: 1, disruptionRisk: 0.1 },
        { id: 'sup_sub_atl', name: 'Alps Glass Interposer', regionId: 'atlantic-corridor', spotCostM: 4.8, purityGrade: 0.99, leadTimeQuarters: 2, disruptionRisk: 0.05 },
      ],
      activeSupplierId: 'sup_sub_pac',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'tech_3d_packaging',
    },
    {
      id: 'hbm_stacks',
      name: 'HBM Memory Stacks',
      nickname: 'Turbo Memory Towers',
      suppliers: [
        { id: 'sup_hbm_hana', name: 'Hana Semi Memory', regionId: 'pacific-island', spotCostM: 6.0, purityGrade: 0.99, leadTimeQuarters: 1, disruptionRisk: 0.11 },
        { id: 'sup_hbm_des', name: 'Sonora DRAM Foundry', regionId: 'desert-subsidy', spotCostM: 5.4, purityGrade: 0.95, leadTimeQuarters: 2, disruptionRisk: 0.07 },
      ],
      activeSupplierId: 'sup_hbm_hana',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'm4_hbm_memory',
    },
    {
      id: 'optics_mirrors',
      name: 'Precision Bragg Optics Mirrors',
      nickname: 'Atomic Mirrors',
      suppliers: [
        { id: 'sup_opt_van', name: 'Vanguard Litho Optics', regionId: 'atlantic-corridor', spotCostM: 6.5, purityGrade: 1.0, leadTimeQuarters: 2, disruptionRisk: 0.12 },
        { id: 'sup_opt_pac', name: 'Kansai Precision Glass', regionId: 'pacific-island', spotCostM: 5.8, purityGrade: 0.96, leadTimeQuarters: 2, disruptionRisk: 0.1 },
      ],
      activeSupplierId: 'sup_opt_van',
      dualSourced: false,
      offtakeContractQuarters: 0,
      verticalIntegrated: false,
      stockpileQuarters: 2,
      disruptedQuarters: 0,
      fabipediaId: 'corp_optics_monopoly',
    },
  ];
}

export function evaluateSupplyChainModifiers(materials: readonly MaterialChannelState[]) {
  let purityDefectMult = 1.0;
  let carryingAndSpotDeltaM = 0;
  let bottlenecks: string[] = [];
  let hbmAvailable = true;

  for (const m of materials) {
    const sup = m.suppliers.find((s) => s.id === m.activeSupplierId) ?? m.suppliers[0]!;
    // Carrying cost for stockpiles above 2 quarters
    if (m.stockpileQuarters > 2) {
      carryingAndSpotDeltaM += (m.stockpileQuarters - 2) * 0.45;
    }
    // Offtake or vertical integration trims quarterly material spend
    if (m.verticalIntegrated) {
      carryingAndSpotDeltaM -= sup.spotCostM * 0.35;
      purityDefectMult *= 0.975;
    } else if (m.offtakeContractQuarters > 0) {
      carryingAndSpotDeltaM -= sup.spotCostM * 0.18;
    }
    if (m.dualSourced) {
      carryingAndSpotDeltaM += 0.35; // small dual-qualification maintenance
    }

    // Continuous upstream purity -> defect density coupling across all 8 critical materials
    if (!m.verticalIntegrated) {
      purityDefectMult *= 1 + (0.98 - sup.purityGrade) * 0.65;
    }

    // Active disruption with empty stockpile creates a bottleneck AND triggers spot-shortage price spike!
    if (m.disruptedQuarters > 0 && m.stockpileQuarters <= 0 && !m.verticalIntegrated) {
      purityDefectMult *= 1.16;
      carryingAndSpotDeltaM += sup.spotCostM * (m.offtakeContractQuarters > 0 ? 0.22 : 0.58);
      bottlenecks.push(m.nickname);
      if (m.id === 'hbm_stacks') hbmAvailable = false;
    }
  }

  return {
    purityDefectMult: Math.max(0.84, Math.min(1.5, purityDefectMult)),
    carryingAndSpotDeltaM: Number(carryingAndSpotDeltaM.toFixed(1)),
    bottlenecks,
    hbmAvailable,
  };
}

export function stepSupplyChainQuarter(
  materials: readonly MaterialChannelState[],
  rngState: number,
  tension: number,
): { nextMaterials: MaterialChannelState[]; nextRngState: number } {
  let rng = rngState;
  const nextMaterials = materials.map((m) => {
    const sup = m.suppliers.find((s) => s.id === m.activeSupplierId) ?? m.suppliers[0]!;
    const r = nextRngStep(rng);
    rng = r.nextState;

    let disrupted = Math.max(0, m.disruptedQuarters - 1);
    let stockpile = m.stockpileQuarters;

    // Trigger rare upstream disruption if not vertically integrated
    const tensionMult = tension > 60 ? 1.45 : 1.0;
    const risk = m.verticalIntegrated
      ? 0
      : sup.disruptionRisk * (m.dualSourced ? 0.35 : 1.0) * tensionMult * 0.35;
    if (disrupted === 0 && r.value < risk) {
      disrupted = 2;
    }

    if (disrupted > 0 && stockpile > 0) {
      stockpile = Math.max(0, stockpile - 1);
    }

    return {
      ...m,
      disruptedQuarters: disrupted,
      stockpileQuarters: stockpile,
      offtakeContractQuarters: Math.max(0, m.offtakeContractQuarters - 1),
    };
  });

  return { nextMaterials, nextRngState: rng };
}

function applyInstantContractCheck(draft: GameState): GameState {
  const ev = evaluateSideContracts(draft);
  const mutMod = getMutatorModifiers(draft.activeMutators);
  return applyContractEvalResult(draft, ev, mutMod.tensionFloor);
}

export function manageSupplyMaterial(
  state: GameState,
  materialId: MaterialId,
  action: 'switch_supplier' | 'dual_source' | 'stockpile' | 'offtake' | 'vertical_integrate',
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, message: 'Campaign has ended.' };
  }
  const mat = state.supplyChain.find((m) => m.id === materialId);
  if (!mat) return { state, ok: false, message: 'Material channel not found.' };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(mat.fabipediaId);
  fabSet.add('m4_supply_chain');

  if (action === 'switch_supplier') {
    const used = state.supplierSwitchesThisQuarter ?? 0;
    if (used >= 4) {
      return {
        state,
        ok: false,
        message: 'Procurement capacity reached (max 4 vendor switches per quarter).',
      };
    }
    const idx = mat.suppliers.findIndex((s) => s.id === mat.activeSupplierId);
    const nextSup = mat.suppliers[(idx + 1) % mat.suppliers.length]!;
    return {
      ok: true,
      message: `Switched ${mat.name} supplier to ${nextSup.name} (Purity ${Math.round(nextSup.purityGrade * 100)}%).`,
      state: {
        ...state,
        supplierSwitchesThisQuarter: used + 1,
        supplyChain: state.supplyChain.map((m) =>
          m.id === materialId ? { ...m, activeSupplierId: nextSup.id } : m,
        ),
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  if (action === 'dual_source') {
    if (mat.dualSourced) return { state, ok: false, message: 'Already dual-sourced.' };
    const costM = 16;
    if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M to qualify backup vendor.` };
    return {
      ok: true,
      message: `Dual-sourced ${mat.name}! Disruption risk slashed by 65%.`,
      state: applyInstantContractCheck({
        ...state,
        cashM: Number((state.cashM - costM).toFixed(1)),
        supplyChain: state.supplyChain.map((m) =>
          m.id === materialId ? { ...m, dualSourced: true } : m,
        ),
        unlockedFabipedia: Array.from(fabSet),
      }),
    };
  }

  if (action === 'stockpile') {
    if (mat.stockpileQuarters >= 6) return { state, ok: false, message: 'Stockpile already at max 6 quarters.' };
    const costM = 12;
    if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M to buy strategic buffer.` };
    return {
      ok: true,
      message: `Added +2 quarters of ${mat.nickname} strategic reserve.`,
      state: applyInstantContractCheck({
        ...state,
        cashM: Number((state.cashM - costM).toFixed(1)),
        supplyChain: state.supplyChain.map((m) =>
          m.id === materialId ? { ...m, stockpileQuarters: Math.min(6, m.stockpileQuarters + 2) } : m,
        ),
        unlockedFabipedia: Array.from(fabSet),
      }),
    };
  }

  if (action === 'offtake') {
    if (mat.offtakeContractQuarters >= 6) {
      return { state, ok: false, message: 'Long-term offtake contract is already locked in.' };
    }
    const costM = 20;
    if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M for 8-quarter offtake deposit.` };
    return {
      ok: true,
      message: `Locked 8-quarter offtake pricing on ${mat.name}!`,
      state: {
        ...state,
        cashM: Number((state.cashM - costM).toFixed(1)),
        supplyChain: state.supplyChain.map((m) =>
          m.id === materialId ? { ...m, offtakeContractQuarters: 8 } : m,
        ),
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  // vertical_integrate
  if (mat.verticalIntegrated) return { state, ok: false, message: 'Already vertically integrated.' };
  const costM = 58;
  if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M for captive production line.` };
  fabSet.add('corp_vertical_integration');
  return {
    ok: true,
    message: `Vertically integrated ${mat.name}! Zero external disruption risk + higher purity.`,
    state: applyInstantContractCheck({
      ...state,
      cashM: Number((state.cashM - costM).toFixed(1)),
      supplyChain: state.supplyChain.map((m) =>
        m.id === materialId
          ? { ...m, verticalIntegrated: true, disruptedQuarters: 0, stockpileQuarters: 6 }
          : m,
      ),
      unlockedFabipedia: Array.from(fabSet),
    }),
  };
}
