import { nextRngStep } from './prng';
import type { GameState } from './types';

export type ScientistSpecialty =
  | 'Lithography Physicist'
  | 'Thermal/Microfluidics Engineer'
  | 'Advanced Packaging Architect'
  | 'AI/Tensor Compiler Lead'
  | 'Materials Chemist'
  | 'Rad-Hard Space Engineer';

export type ScientistAssignment = 'cleanroom' | 'rd' | 'sabbatical';

export interface ScientistProfile {
  id: string;
  name: string;
  specialty: ScientistSpecialty;
  nickname: string;
  skillTier: 1 | 2 | 3 | 4 | 5;
  hireCostM: number;
  salaryPerQuarterM: number;
  recruited: boolean;
  assignment: ScientistAssignment;
  morale: number; // 0..100
  burnout: number; // 0..100
  poachingRisk: number; // 0..100
  poachAlertActive: boolean;
  lastPublishQuarter?: number;
  lastClassifyQuarter?: number;
  bonusSummary: string;
  fabipediaId: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function createInitialScientists(): ScientistProfile[] {
  return [
    {
      id: 'sci_elena_cho',
      name: 'Dr. Elena Cho',
      specialty: 'Lithography Physicist',
      nickname: 'EUV Optics Wizard',
      skillTier: 4,
      hireCostM: 28,
      salaryPerQuarterM: 3.5,
      recruited: true,
      assignment: 'cleanroom',
      morale: 82,
      burnout: 18,
      poachingRisk: 22,
      poachAlertActive: false,
      bonusSummary: '-10% defect density on cleanroom or +10 R&D/qtr in Brain Lab.',
      fabipediaId: 'tech_euv_litho',
    },
    {
      id: 'sci_arjun_patel',
      name: 'Dr. Arjun Patel',
      specialty: 'Thermal/Microfluidics Engineer',
      nickname: 'Micro-Chiller Guru',
      skillTier: 3,
      hireCostM: 22,
      salaryPerQuarterM: 2.8,
      recruited: false,
      assignment: 'cleanroom',
      morale: 76,
      burnout: 12,
      poachingRisk: 18,
      poachAlertActive: false,
      bonusSummary: '+18% campus cooling headroom or +7 R&D/qtr.',
      fabipediaId: 'tech_thermal_drift',
    },
    {
      id: 'sci_hana_suzuki',
      name: 'Dr. Hana Suzuki',
      specialty: 'Advanced Packaging Architect',
      nickname: '3D Chiplet Master',
      skillTier: 5,
      hireCostM: 38,
      salaryPerQuarterM: 4.4,
      recruited: false,
      assignment: 'cleanroom',
      morale: 80,
      burnout: 15,
      poachingRisk: 34,
      poachAlertActive: false,
      bonusSummary: '+25% 3D packaging throughput & +8% HBM SKU margin or +12 R&D/qtr.',
      fabipediaId: 'tech_3d_packaging',
    },
    {
      id: 'sci_liam_oconnor',
      name: 'Dr. Liam O’Connor',
      specialty: 'AI/Tensor Compiler Lead',
      nickname: 'Benchmark Whisperer',
      skillTier: 4,
      hireCostM: 32,
      salaryPerQuarterM: 3.8,
      recruited: false,
      assignment: 'rd',
      morale: 78,
      burnout: 20,
      poachingRisk: 30,
      poachAlertActive: false,
      bonusSummary: '+14% AI GPU/Accelerator SKU revenue & benchmark crown boost.',
      fabipediaId: 'm4_gpu_binning',
    },
    {
      id: 'sci_sofia_mendez',
      name: 'Dr. Sofia Mendez',
      specialty: 'Materials Chemist',
      nickname: 'Photoresist Alchemist',
      skillTier: 3,
      hireCostM: 24,
      salaryPerQuarterM: 3.0,
      recruited: false,
      assignment: 'cleanroom',
      morale: 84,
      burnout: 10,
      poachingRisk: 16,
      poachAlertActive: false,
      bonusSummary: '-9% material impurity defects & +12% UPW efficiency.',
      fabipediaId: 'm4_supply_chain',
    },
    {
      id: 'sci_kwame_mensah',
      name: 'Dr. Kwame Mensah',
      specialty: 'Rad-Hard Space Engineer',
      nickname: 'Orbital Shield Lead',
      skillTier: 5,
      hireCostM: 40,
      salaryPerQuarterM: 4.5,
      recruited: false,
      assignment: 'rd',
      morale: 80,
      burnout: 14,
      poachingRisk: 26,
      poachAlertActive: false,
      bonusSummary: '+14% Orbital Launch success & +12 R&D/qtr toward Space/Defense.',
      fabipediaId: 'defense_rad_hard',
    },
    {
      id: 'sci_nina_berg',
      name: 'Dr. Nina Bergstrom',
      specialty: 'Lithography Physicist',
      nickname: 'High-NA Reticle Lead',
      skillTier: 5,
      hireCostM: 42,
      salaryPerQuarterM: 4.8,
      recruited: false,
      assignment: 'rd',
      morale: 75,
      burnout: 16,
      poachingRisk: 38,
      poachAlertActive: false,
      bonusSummary: '-12% base defect density or +14 R&D/qtr.',
      fabipediaId: 'm4_scientists_rd',
    },
    {
      id: 'sci_david_chen',
      name: 'Dr. David Wen',
      specialty: 'Materials Chemist',
      nickname: 'Zero-G Crystal Pioneer',
      skillTier: 4,
      hireCostM: 30,
      salaryPerQuarterM: 3.4,
      recruited: false,
      assignment: 'cleanroom',
      morale: 79,
      burnout: 12,
      poachingRisk: 24,
      poachAlertActive: false,
      bonusSummary: '-8% defect density & faster node learning curve.',
      fabipediaId: 'space_microgravity',
    },
  ];
}

export function createFrontierScientists(): ScientistProfile[] {
  return [
    {
      id: 'sci_aris_patel',
      name: 'Dr. Aris Patel',
      specialty: 'Advanced Packaging Architect',
      nickname: 'Silicon Photonics Lead',
      skillTier: 5,
      hireCostM: 44,
      salaryPerQuarterM: 4.9,
      recruited: false,
      assignment: 'rd',
      morale: 80,
      burnout: 14,
      poachingRisk: 36,
      poachAlertActive: false,
      bonusSummary: '+25% optical packaging & +8% GPU/Photonic SKU margin.',
      fabipediaId: 'exp1_silicon_photonics',
    },
    {
      id: 'sci_linnea_lindqvist',
      name: 'Dr. Linnea Lindqvist',
      specialty: 'Thermal/Microfluidics Engineer',
      nickname: 'Cryo-Quantum Physicist',
      skillTier: 5,
      hireCostM: 46,
      salaryPerQuarterM: 5.0,
      recruited: false,
      assignment: 'cleanroom',
      morale: 82,
      burnout: 12,
      poachingRisk: 34,
      poachAlertActive: false,
      bonusSummary: '+28% cryo-cooling headroom & top-tier R&D output.',
      fabipediaId: 'exp1_dilution_cryo',
    },
  ];
}

export function getScientistAggregates(scientists: readonly ScientistProfile[]) {
  let defectMult = 1.0;
  let coolingMult = 1.0;
  let packagingMult = 1.0;
  let upwMult = 1.0;
  let bonusRd = 0;
  let salaryM = 0;
  let gpuRevenueMult = 1.0;
  let launchBonus = 0;

  for (const s of scientists) {
    if (!s.recruited) continue;
    salaryM += s.salaryPerQuarterM;
    if (s.assignment === 'sabbatical') continue;

    // Burnout > 70 cuts scientist effectiveness by 45%
    const eff = s.burnout > 70 ? 0.55 : s.morale >= 75 ? 1.1 : 1.0;

    if (s.assignment === 'rd') {
      bonusRd += Math.round((2 + s.skillTier * 2.2) * eff);
    }

    switch (s.specialty) {
      case 'Lithography Physicist':
        if (s.assignment === 'cleanroom') defectMult *= 1 - 0.025 * s.skillTier * eff;
        break;
      case 'Thermal/Microfluidics Engineer':
        if (s.assignment === 'cleanroom') coolingMult *= 1 + 0.055 * s.skillTier * eff;
        break;
      case 'Advanced Packaging Architect':
        if (s.assignment === 'cleanroom') packagingMult *= 1 + 0.05 * s.skillTier * eff;
        gpuRevenueMult *= 1 + 0.015 * s.skillTier * eff;
        break;
      case 'AI/Tensor Compiler Lead':
        gpuRevenueMult *= 1 + 0.032 * s.skillTier * eff;
        break;
      case 'Materials Chemist':
        if (s.assignment === 'cleanroom') {
          defectMult *= 1 - 0.022 * s.skillTier * eff;
          upwMult *= 1 + 0.035 * s.skillTier * eff;
        }
        break;
      case 'Rad-Hard Space Engineer':
        launchBonus += 0.028 * s.skillTier * eff;
        break;
    }
  }

  return {
    defectMult: Math.max(0.68, defectMult),
    coolingMult,
    packagingMult,
    upwMult,
    bonusRd,
    salaryM: Number(salaryM.toFixed(1)),
    gpuRevenueMult,
    launchBonus,
  };
}

export function recruitScientist(
  state: GameState,
  scientistId: string,
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  const sci = state.scientists.find((s) => s.id === scientistId);
  if (!sci) return { state, ok: false, message: 'Scientist not found.' };
  if (sci.recruited) return { state, ok: false, message: `${sci.name} is already on your team.` };
  if (state.cashM < sci.hireCostM) {
    return { state, ok: false, message: `Need $${sci.hireCostM}M signing package.` };
  }

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(sci.fabipediaId);
  fabSet.add('m4_scientists_rd');

  return {
    ok: true,
    message: `Recruited ${sci.name} (${sci.nickname}) for $${sci.hireCostM}M!`,
    state: {
      ...state,
      cashM: Number((state.cashM - sci.hireCostM).toFixed(1)),
      scientists: state.scientists.map((s) =>
        s.id === scientistId ? { ...s, recruited: true, assignment: 'cleanroom' } : s,
      ),
      unlockedFabipedia: Array.from(fabSet),
      visualCues: [
        {
          id: `cue_sci_${scientistId}_${state.quarter}`,
          x: 4,
          y: 3,
          text: `Hired ${sci.name.split(' ')[1]}!`,
          tone: 'positive',
          quarter: state.quarter,
        },
      ],
    },
  };
}

export function assignScientist(
  state: GameState,
  scientistId: string,
  assignment: ScientistAssignment,
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  if (assignment !== 'cleanroom' && assignment !== 'rd' && assignment !== 'sabbatical') {
    return { state, ok: false, message: 'Invalid scientist assignment.' };
  }
  const sci = state.scientists.find((s) => s.id === scientistId && s.recruited);
  if (!sci) return { state, ok: false, message: 'Recruit this scientist first.' };

  return {
    ok: true,
    message: `Assigned ${sci.name} to ${assignment === 'sabbatical' ? 'Rest & Sabbatical' : assignment === 'rd' ? 'Brain Lab R&D' : 'Cleanroom Floor'}.`,
    state: {
      ...state,
      scientists: state.scientists.map((s) =>
        s.id === scientistId ? { ...s, assignment } : s,
      ),
    },
  };
}

export function scientistPaperPolicy(
  state: GameState,
  scientistId: string,
  policy: 'publish_open' | 'classify_secret' | 'counter_offer',
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') return { state, ok: false, message: 'Campaign has ended.' };
  if (policy !== 'publish_open' && policy !== 'classify_secret' && policy !== 'counter_offer') {
    return { state, ok: false, message: 'Invalid publication policy.' };
  }
  const sci = state.scientists.find((s) => s.id === scientistId && s.recruited);
  if (!sci) return { state, ok: false, message: 'Recruit this scientist first.' };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add('m4_scientists_rd');

  if (policy === 'publish_open') {
    if (sci.lastPublishQuarter !== undefined && state.quarter - sci.lastPublishQuarter < 3) {
      const wait = 3 - (state.quarter - sci.lastPublishQuarter);
      return {
        state,
        ok: false,
        message: `${sci.name} needs ${wait} more quarter${wait === 1 ? '' : 's'} of lab results before publishing another open paper.`,
      };
    }
    // Open publication boosts reputation, morale & grants, helps rivals slightly
    const grantM = 18 + sci.skillTier * 3;
    return {
      ok: true,
      message: `${sci.name} published an open paper! +$${grantM}M research grant, -4 Tension, +12 Morale.`,
      state: {
        ...state,
        cashM: Number((state.cashM + grantM).toFixed(1)),
        tension: Number(Math.max(0, state.tension - 4).toFixed(1)),
        scientists: state.scientists.map((s) =>
          s.id === scientistId
            ? {
                ...s,
                morale: clamp(s.morale + 12, 0, 100),
                burnout: clamp(s.burnout - 6, 0, 100),
                lastPublishQuarter: state.quarter,
              }
            : s,
        ),
        corps: state.corps.map((c) =>
          c.sector === 'foundry' && !c.acquiredByPlayer
            ? { ...c, yieldPct: Math.min(95, c.yieldPct + 1.2) }
            : c,
        ),
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  if (policy === 'classify_secret') {
    if (sci.lastClassifyQuarter !== undefined && state.quarter - sci.lastClassifyQuarter < 3) {
      const wait = 3 - (state.quarter - sci.lastClassifyQuarter);
      return {
        state,
        ok: false,
        message: `${sci.name} needs ${wait} more quarter${wait === 1 ? '' : 's'} before filing another classified breakthrough.`,
      };
    }
    // Classify as trade secret: +R&D moat, raises espionage target suspicion/heat slightly
    const rdGain = 14 + sci.skillTier * 3;
    return {
      ok: true,
      message: `Classified ${sci.name}’s discovery as Trade Secret: +${rdGain} R&D moat (+6 Suspicion profile).`,
      state: {
        ...state,
        rdPoints: Number((state.rdPoints + rdGain).toFixed(1)),
        suspicion: clamp(state.suspicion + 6, 0, 100),
        scientists: state.scientists.map((s) =>
          s.id === scientistId
            ? {
                ...s,
                burnout: clamp(s.burnout + 8, 0, 100),
                poachingRisk: clamp(s.poachingRisk + 10, 0, 100),
                lastClassifyQuarter: state.quarter,
              }
            : s,
        ),
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  // counter_offer poaching bid
  const bonusCostM = 16 + sci.skillTier * 2;
  if (state.cashM < bonusCostM) {
    return { state, ok: false, message: `Need $${bonusCostM}M equity retention grant.` };
  }
  return {
    ok: true,
    message: `Retained ${sci.name} with $${bonusCostM}M equity package! Poaching threat cleared.`,
    state: {
      ...state,
      cashM: Number((state.cashM - bonusCostM).toFixed(1)),
      scientists: state.scientists.map((s) =>
        s.id === scientistId
          ? {
              ...s,
              morale: clamp(s.morale + 18, 0, 100),
              burnout: clamp(s.burnout - 10, 0, 100),
              poachingRisk: clamp(s.poachingRisk - 28, 5, 100),
              poachAlertActive: false,
            }
          : s,
      ),
      unlockedFabipedia: Array.from(fabSet),
    },
  };
}

export function stepScientistsQuarter(
  scientists: readonly ScientistProfile[],
  rngState: number,
  nonPoachActive: boolean,
): { nextScientists: ScientistProfile[]; nextRngState: number } {
  let rng = rngState;
  const nextScientists = scientists.map((s) => {
    if (!s.recruited) return s;
    const r = nextRngStep(rng);
    rng = r.nextState;

    const nextBurnout =
      s.assignment === 'sabbatical'
        ? clamp(s.burnout - 26, 0, 100)
        : clamp(s.burnout + 6, 0, 100);
    const nextMorale =
      s.assignment === 'sabbatical'
        ? clamp(s.morale + 14, 0, 100)
        : clamp(s.morale - (nextBurnout > 65 ? 5 : 1), 15, 100);
    const nextPoachRisk = nonPoachActive
      ? clamp(s.poachingRisk - 10, 5, 100)
      : clamp(s.poachingRisk + (nextMorale < 55 ? 7 : 1), 5, 95);

    const poachAlertActive =
      !nonPoachActive && (s.poachAlertActive || (nextPoachRisk >= 52 && r.value < 0.25));

    return {
      ...s,
      burnout: nextBurnout,
      morale: nextMorale,
      poachingRisk: nextPoachRisk,
      poachAlertActive,
    };
  });

  return { nextScientists, nextRngState: rng };
}
