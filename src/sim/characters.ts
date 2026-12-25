import { nextRngStep } from './prng';
import type { GameState } from './types';

export type CharacterArchetype =
  | 'Rival CEO'
  | 'Foundry Director'
  | 'Trade Minister'
  | 'Board Fixer'
  | 'Security Chief';

export type CharacterTrait =
  | 'Aggressive Pricer'
  | 'Leak-Prone'
  | 'Export Hawk'
  | 'Perfectionist'
  | 'Deal-Maker'
  | 'Shadow Broker'
  | 'Visionary'
  | 'Bureaucratic';

export interface CharacterProfile {
  id: string;
  name: string;
  title: string;
  archetype: CharacterArchetype;
  orgLabel: string;
  avatarColor: string;
  initials: string;
  traits: [CharacterTrait, CharacterTrait];
  affinity: number; // -100..+100
  leverage: number; // 0..100 (favors player holds over them)
  loyalty: number; // 0..100 (higher = lower whistleblower risk)
  scandalRisk: number; // 0..100
  lastSummitQuarter?: number;
  lastFavorQuarter?: number;
  lastVettedQuarter?: number;
  callout: string;
  fabipediaId: string;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

export function createInitialCharacters(): CharacterProfile[] {
  return [
    // Rival CEOs (4)
    {
      id: 'char_wei_lin',
      name: 'Wei-Chen Kuo',
      title: 'Chief Executive',
      archetype: 'Rival CEO',
      orgLabel: 'Formosa Foundry',
      avatarColor: '#0d9488',
      initials: 'WK',
      traits: ['Perfectionist', 'Visionary'],
      affinity: -15,
      leverage: 10,
      loyalty: 65,
      scandalRisk: 14,
      callout: 'Yield is earned millimeter by millimeter—never rush a reticle.',
      fabipediaId: 'm4_characters_diplomacy',
    },
    {
      id: 'char_viktor_sato',
      name: 'Viktor Kurosawa',
      title: 'Managing Raider',
      archetype: 'Rival CEO',
      orgLabel: 'ByteForge Fab',
      avatarColor: '#e11d48',
      initials: 'VK',
      traits: ['Aggressive Pricer', 'Shadow Broker'],
      affinity: -42,
      leverage: 15,
      loyalty: 32,
      scandalRisk: 48,
      callout: 'If your cash dips below $120M, my bankers will make your board an offer.',
      fabipediaId: 'corp_poison_pill',
    },
    {
      id: 'char_sora_park',
      name: 'Sora Ji-Hoon',
      title: 'President',
      archetype: 'Rival CEO',
      orgLabel: 'Hana Semi',
      avatarColor: '#7c3aed',
      initials: 'SJ',
      traits: ['Deal-Maker', 'Perfectionist'],
      affinity: 30,
      leverage: 20,
      loyalty: 74,
      scandalRisk: 12,
      callout: 'Our 3D HBM interposers pair smoothly with your logic wafers—let’s co-develop.',
      fabipediaId: 'tech_3d_packaging',
    },
    {
      id: 'char_marcus_hale',
      name: 'Marcus Hale',
      title: 'Chief Executive',
      archetype: 'Rival CEO',
      orgLabel: 'NovaCore Compute',
      avatarColor: '#2563eb',
      initials: 'MH',
      traits: ['Visionary', 'Aggressive Pricer'],
      affinity: 22,
      leverage: 18,
      loyalty: 58,
      scandalRisk: 22,
      callout: 'Give me 100%-binned AI GPUs with HBM4 stacks and name your margin.',
      fabipediaId: 'm4_gpu_binning',
    },
    // Foundry Directors (4)
    {
      id: 'char_maya_lin',
      name: 'Dr. Maya Lin',
      title: 'Chief Yield Officer',
      archetype: 'Foundry Director',
      orgLabel: 'Your Megafab',
      avatarColor: '#10b981',
      initials: 'ML',
      traits: ['Perfectionist', 'Visionary'],
      affinity: 78,
      leverage: 40,
      loyalty: 92,
      scandalRisk: 5,
      callout: 'Keep dust down and chillers cool—Murphy’s law spares no wafer.',
      fabipediaId: 'tech_murphy_yield',
    },
    {
      id: 'char_henrik_holm',
      name: 'Henrik Holm',
      title: 'Optics Delivery VP',
      archetype: 'Foundry Director',
      orgLabel: 'Vanguard Litho',
      avatarColor: '#0284c7',
      initials: 'HH',
      traits: ['Perfectionist', 'Bureaucratic'],
      affinity: 18,
      leverage: 12,
      loyalty: 76,
      scandalRisk: 10,
      callout: 'Every Bragg mirror takes six months to polish; priority equity unlocks early slots.',
      fabipediaId: 'corp_optics_monopoly',
    },
    {
      id: 'char_priya_nair',
      name: 'Priya Nair',
      title: 'Cleanroom Operations Lead',
      archetype: 'Foundry Director',
      orgLabel: 'Your Megafab',
      avatarColor: '#0891b2',
      initials: 'PN',
      traits: ['Perfectionist', 'Deal-Maker'],
      affinity: 66,
      leverage: 30,
      loyalty: 84,
      scandalRisk: 9,
      callout: 'Dual-sourcing photoresist and neon prevents sudden cleanroom dry spells.',
      fabipediaId: 'm4_supply_chain',
    },
    {
      id: 'char_tomas_vega',
      name: 'Tomas Vega',
      title: 'Packaging VP',
      archetype: 'Foundry Director',
      orgLabel: 'Kestrel Silicon',
      avatarColor: '#d97706',
      initials: 'TV',
      traits: ['Leak-Prone', 'Deal-Maker'],
      affinity: 12,
      leverage: 24,
      loyalty: 44,
      scandalRisk: 38,
      callout: 'Kestrel’s balance sheet is stretched thin—word travels fast at industry dinners.',
      fabipediaId: 'corp_antitrust_ma',
    },
    // Trade Ministers (4)
    {
      id: 'char_claire_duval',
      name: 'Minister Claire Duval',
      title: 'Atlantic Trade Envoy',
      archetype: 'Trade Minister',
      orgLabel: 'Atlantic Accord',
      avatarColor: '#4f46e5',
      initials: 'CD',
      traits: ['Deal-Maker', 'Bureaucratic'],
      affinity: 26,
      leverage: 22,
      loyalty: 70,
      scandalRisk: 15,
      callout: 'Transparent audit logs unlock treaty rebates and calm export committees.',
      fabipediaId: 'region_atlantic_corridor',
    },
    {
      id: 'char_kenji_watanabe',
      name: 'Minister Kenji Morita',
      title: 'Pacific Maritime Trade',
      archetype: 'Trade Minister',
      orgLabel: 'Pacific Council',
      avatarColor: '#14b8a6',
      initials: 'KM',
      traits: ['Export Hawk', 'Bureaucratic'],
      affinity: 8,
      leverage: 16,
      loyalty: 62,
      scandalRisk: 20,
      callout: 'Strait shipping lanes stay open only while diplomatic tension stays below 75.',
      fabipediaId: 'm4_logistics_lanes',
    },
    {
      id: 'char_senator_cole',
      name: 'Director Evelyn Cole',
      title: 'Industrial Subsidy Chair',
      archetype: 'Trade Minister',
      orgLabel: 'Desert Corridor',
      avatarColor: '#f59e0b',
      initials: 'EC',
      traits: ['Export Hawk', 'Deal-Maker'],
      affinity: 16,
      leverage: 28,
      loyalty: 55,
      scandalRisk: 30,
      callout: 'Deliver local engineering jobs and Trusted Foundry lines, and subsidies flow.',
      fabipediaId: 'event_subsidy_acts',
    },
    {
      id: 'char_astrid_lind',
      name: 'Minister Astrid Lind',
      title: 'Nordic Clean Grid Envoy',
      archetype: 'Trade Minister',
      orgLabel: 'Northern Hydro',
      avatarColor: '#3b82f6',
      initials: 'AL',
      traits: ['Visionary', 'Perfectionist'],
      affinity: 34,
      leverage: 20,
      loyalty: 82,
      scandalRisk: 8,
      callout: 'Zero-carbon hydro and closed-loop water earn green-bond discounts.',
      fabipediaId: 'region_northern_hydro',
    },
    // Board Fixers (4)
    {
      id: 'char_arthur_vance',
      name: 'Arthur Vance',
      title: 'Senior Board Fixer',
      archetype: 'Board Fixer',
      orgLabel: 'Foundry Board',
      avatarColor: '#6366f1',
      initials: 'AV',
      traits: ['Shadow Broker', 'Deal-Maker'],
      affinity: 48,
      leverage: 45,
      loyalty: 60,
      scandalRisk: 42,
      callout: 'Need a quiet export waiver or NDA hush? Just watch the audit exposure meter.',
      fabipediaId: 'm4_backroom_deals',
    },
    {
      id: 'char_nadia_khoury',
      name: 'Nadia Khoury',
      title: 'M&A Investment Banker',
      archetype: 'Board Fixer',
      orgLabel: 'Meridian Capital',
      avatarColor: '#ec4899',
      initials: 'NK',
      traits: ['Aggressive Pricer', 'Deal-Maker'],
      affinity: 35,
      leverage: 32,
      loyalty: 54,
      scandalRisk: 34,
      callout: 'Buy 30% of Vanguard or Nordic early to lock supplier priority before rivals bid.',
      fabipediaId: 'corp_vertical_integration',
    },
    {
      id: 'char_graham_pierce',
      name: 'Graham Pierce',
      title: 'Institutional Shareholder',
      archetype: 'Board Fixer',
      orgLabel: 'Apex Pension Fund',
      avatarColor: '#64748b',
      initials: 'GP',
      traits: ['Bureaucratic', 'Aggressive Pricer'],
      affinity: 20,
      leverage: 15,
      loyalty: 50,
      scandalRisk: 18,
      callout: 'Harvesting lower-bin dies into Pro & Mainstream SKUs protects quarterly gross margins.',
      fabipediaId: 'm4_sku_lifecycle',
    },
    {
      id: 'char_elena_rostova',
      name: 'Elena Orlova',
      title: 'Shell Logistics Broker',
      archetype: 'Board Fixer',
      orgLabel: 'Freeport Trading',
      avatarColor: '#f43f5e',
      initials: 'EO',
      traits: ['Shadow Broker', 'Leak-Prone'],
      affinity: 10,
      leverage: 36,
      loyalty: 34,
      scandalRisk: 62,
      callout: 'Gray-market shell routing pays +40% margin—until customs inspectors open a crate.',
      fabipediaId: 'm4_backroom_deals',
    },
    // Security & Intelligence Chiefs (4)
    {
      id: 'char_gen_okafor',
      name: 'Gen. Samuel Okafor',
      title: 'Trusted Foundry Director',
      archetype: 'Security Chief',
      orgLabel: 'Ironcrest Defense',
      avatarColor: '#059669',
      initials: 'SO',
      traits: ['Export Hawk', 'Perfectionist'],
      affinity: 22,
      leverage: 20,
      loyalty: 85,
      scandalRisk: 10,
      callout: 'Rad-hard mil-spec silicon pays richly, provided you never leak cleared masks.',
      fabipediaId: 'defense_trusted_foundry',
    },
    {
      id: 'char_mei_zhou',
      name: 'Director Mei-Ling Tan',
      title: 'Counter-Intel Chief',
      archetype: 'Security Chief',
      orgLabel: 'Your Security Ops',
      avatarColor: '#8b5cf6',
      initials: 'MT',
      traits: ['Shadow Broker', 'Perfectionist'],
      affinity: 62,
      leverage: 48,
      loyalty: 88,
      scandalRisk: 16,
      callout: 'Keep a Honeytrap active before launching blueprint recon—it masks our digital trail.',
      fabipediaId: 'corp_counter_intel',
    },
    {
      id: 'char_cmdr_reid',
      name: 'Cmdr. Diana Reid',
      title: 'Orbital Launch Director',
      archetype: 'Security Chief',
      orgLabel: 'Aegis Orbital',
      avatarColor: '#0ea5e9',
      initials: 'DR',
      traits: ['Visionary', 'Perfectionist'],
      affinity: 32,
      leverage: 22,
      loyalty: 80,
      scandalRisk: 8,
      callout: 'Microgravity crystal growth removes Earth convection streaks—a leap for 1.4nm yield.',
      fabipediaId: 'space_microgravity',
    },
    {
      id: 'char_darius_kane',
      name: 'Inspector Darius Kane',
      title: 'Antitrust & Export Auditor',
      archetype: 'Security Chief',
      orgLabel: 'Global Trade Watch',
      avatarColor: '#dc2626',
      initials: 'DK',
      traits: ['Export Hawk', 'Bureaucratic'],
      affinity: -10,
      leverage: 8,
      loyalty: 90,
      scandalRisk: 4,
      callout: 'If your Audit Heat crosses 70, my tribunal will subpoena every backroom ledger.',
      fabipediaId: 'm4_whistleblower_audits',
    },
  ];
}

export function createFrontierCharacters(): CharacterProfile[] {
  return [
    {
      id: 'char_marcus_lind',
      name: 'Marcus Lind',
      title: 'CEO, Lumen Photonics',
      archetype: 'Rival CEO',
      orgLabel: 'Lumen Photonics',
      avatarColor: '#a855f7',
      initials: 'ML',
      traits: ['Visionary', 'Deal-Maker'],
      affinity: 24,
      leverage: 16,
      loyalty: 74,
      scandalRisk: 10,
      callout: 'Copper traces are dying at 2nm—co-packaged laser waveguides are the only road forward.',
      fabipediaId: 'exp1_silicon_photonics',
    },
    {
      id: 'char_elena_rostova',
      name: 'Dr. Elena Rostova',
      title: 'CEO, Helvetia Cryo-Systems',
      archetype: 'Foundry Director',
      orgLabel: 'Helvetia Cryo-Systems',
      avatarColor: '#0ea5e9',
      initials: 'ER',
      traits: ['Perfectionist', 'Visionary'],
      affinity: 20,
      leverage: 14,
      loyalty: 82,
      scandalRisk: 6,
      callout: 'At 15 milli-Kelvin, a single stray photon destroys coherence. Build redundant chillers!',
      fabipediaId: 'exp1_dilution_cryo',
    },
    {
      id: 'char_hana_kuroda',
      name: 'Director Hana Kuroda',
      title: 'CEO, Synapse Robotics',
      archetype: 'Rival CEO',
      orgLabel: 'Synapse Robotics',
      avatarColor: '#10b981',
      initials: 'HK',
      traits: ['Aggressive Pricer', 'Deal-Maker'],
      affinity: 16,
      leverage: 18,
      loyalty: 72,
      scandalRisk: 12,
      callout: 'Every autonomous warehouse fleet wants milliwatt neuromorphic brains—deliver volume!',
      fabipediaId: 'exp1_neuromorphic_spiking',
    },
    {
      id: 'char_tomas_silva',
      name: 'Governor Tomas Silva',
      title: 'Cislunar Charter Envoy',
      archetype: 'Trade Minister',
      orgLabel: 'Cislunar Authority',
      avatarColor: '#f59e0b',
      initials: 'TS',
      traits: ['Deal-Maker', 'Bureaucratic'],
      affinity: 14,
      leverage: 26,
      loyalty: 78,
      scandalRisk: 8,
      callout: 'Cislunar regolith mining rights hinge on keeping orbital Tension well below 70.',
      fabipediaId: 'exp1_cislunar_treaty',
    },
  ];
}

export function interactWithCharacter(
  state: GameState,
  characterId: string,
  action: 'build_rapport' | 'cash_favor' | 'loyalty_check',
): { state: GameState; ok: boolean; message: string } {
  if (state.status !== 'playing') {
    return { state, ok: false, message: 'Campaign has ended.' };
  }
  const ch = state.characters.find((c) => c.id === characterId);
  if (!ch) return { state, ok: false, message: 'Character not found.' };

  const fabSet = new Set(state.unlockedFabipedia);
  fabSet.add(ch.fabipediaId);

  if (action === 'build_rapport') {
    if (ch.lastSummitQuarter === state.quarter) {
      return { state, ok: false, message: `Already hosted ${ch.name} this quarter — try again next quarter.` };
    }
    const costM = 12;
    if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M for summit hosting.` };
    const nextChars = state.characters.map((c) =>
      c.id === characterId
        ? {
            ...c,
            affinity: clamp(c.affinity + 16, -100, 100),
            leverage: clamp(c.leverage + 10, 0, 100),
            loyalty: clamp(c.loyalty + 6, 0, 100),
            lastSummitQuarter: state.quarter,
          }
        : c,
    );
    const tensionDelta = ch.archetype === 'Trade Minister' ? -4 : -1;
    return {
      ok: true,
      message: `Hosted ${ch.name} (-$${costM}M): +16 Affinity, +10 Leverage${tensionDelta < -1 ? ', -4 Tension' : ''}.`,
      state: {
        ...state,
        cashM: Number((state.cashM - costM).toFixed(1)),
        tension: Number(clamp(state.tension + tensionDelta, 0, 100).toFixed(1)),
        characters: nextChars,
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  if (action === 'cash_favor') {
    if (ch.lastFavorQuarter === state.quarter) {
      return { state, ok: false, message: `Already called in a favor with ${ch.name} this quarter.` };
    }
    if (ch.leverage < 25) {
      return { state, ok: false, message: `Need at least 25 Leverage with ${ch.name} (have ${ch.leverage}).` };
    }
    if (ch.archetype === 'Security Chief' && state.cashM < 8) {
      return { state, ok: false, message: 'Need $8M compliance filing fee to seal audit review.' };
    }
    const nextChars = state.characters.map((c) =>
      c.id === characterId
        ? { ...c, leverage: clamp(c.leverage - 25, 0, 100), lastFavorQuarter: state.quarter }
        : c,
    );
    let rewardCash = 0;
    let rewardRd = 0;
    let tensionDelta = 0;
    let auditDelta = 0;
    let msg = '';
    if (ch.archetype === 'Trade Minister') {
      tensionDelta = -10;
      msg = `Cashed favor with ${ch.name}: diplomatic intervention lowered Tension by -10!`;
    } else if (ch.archetype === 'Board Fixer') {
      rewardCash = 34;
      auditDelta = 6;
      msg = `Cashed favor with ${ch.name}: structured bridge capital (+$34M, +6 Audit Heat).`;
    } else if (ch.archetype === 'Security Chief') {
      rewardCash = -8;
      auditDelta = -14;
      msg = `Cashed favor with ${ch.name}: independent compliance review (-$8M fee, -14 Audit Heat).`;
    } else {
      rewardRd = 18;
      msg = `Cashed favor with ${ch.name}: shared process insights (+18 R&D).`;
    }

    return {
      ok: true,
      message: msg,
      state: {
        ...state,
        cashM: Number((state.cashM + rewardCash).toFixed(1)),
        rdPoints: Number((state.rdPoints + rewardRd).toFixed(1)),
        tension: Number(clamp(state.tension + tensionDelta, 0, 100).toFixed(1)),
        auditHeat: Number(clamp(state.auditHeat + auditDelta, 0, 100).toFixed(1)),
        characters: nextChars,
        unlockedFabipedia: Array.from(fabSet),
      },
    };
  }

  // loyalty_check: vet internal leaks & reduce scandal exposure (max 1/quarter per character)
  if (ch.lastVettedQuarter === state.quarter) {
    return { state, ok: false, message: `Already completed ethics vetting for ${ch.name} this quarter.` };
  }
  const costM = 10;
  if (state.cashM < costM) return { state, ok: false, message: `Need $${costM}M for ethics & loyalty review.` };
  const nextChars = state.characters.map((c) =>
    c.id === characterId
      ? {
          ...c,
          loyalty: clamp(c.loyalty + 14, 0, 100),
          scandalRisk: clamp(c.scandalRisk - 12, 0, 100),
          lastVettedQuarter: state.quarter,
        }
      : c,
  );
  return {
    ok: true,
    message: `Vetted ${ch.name} (-$${costM}M): +14 Loyalty, -12 Scandal Risk.`,
    state: {
      ...state,
      cashM: Number((state.cashM - costM).toFixed(1)),
      characters: nextChars,
      unlockedFabipedia: Array.from(fabSet),
    },
  };
}

export function stepCharactersQuarter(
  characters: readonly CharacterProfile[],
  rngState: number,
  auditHeat: number,
): {
  nextCharacters: CharacterProfile[];
  whistleblowerTriggered: CharacterProfile | null;
  nextRngState: number;
} {
  let rng = rngState;
  let whistleblowerTriggered: CharacterProfile | null = null;

  const nextCharacters = characters.map((c) => {
    const r = nextRngStep(rng);
    rng = r.nextState;
    const isLeakProne = c.traits.includes('Leak-Prone');
    if (
      !whistleblowerTriggered &&
      auditHeat >= 55 &&
      c.loyalty < 50 &&
      r.value < (isLeakProne ? 0.18 : 0.09)
    ) {
      whistleblowerTriggered = c;
    }
    return {
      ...c,
      scandalRisk: clamp(c.scandalRisk + (auditHeat > 60 ? 2 : -1), 0, 100),
    };
  });

  return { nextCharacters, whistleblowerTriggered, nextRngState: rng };
}
