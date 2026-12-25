import type { CampaignOrScenarioId } from '../data/campaigns';
import type { GameState } from './types';

export interface StoryBeatChoice {
  id: string;
  label: string;
  description: string;
  setsFlag: string;
  effectText: string;
  cashDeltaM?: number;
  rdDelta?: number;
  tensionDelta?: number;
  marketShareDelta?: number;
  auditHeatDelta?: number;
}

export interface StoryBeat {
  id: string;
  scenarioId: CampaignOrScenarioId;
  triggerQuarter: number;
  requiresFlag?: string;
  speakerName: string;
  speakerRole: string;
  speakerInitials: string;
  speakerColor: string;
  transmissionTitle: string;
  body: string;
  fabipediaId: string;
  choices: [StoryBeatChoice, StoryBeatChoice];
}

/**
 * Handcrafted branching narrative transmissions across Acts I–V.
 * Choices set persistent storyFlags that shape subsequent beats & rewards.
 */
export const STORY_BEATS: StoryBeat[] = [
  // Act I: Startup Cleanroom
  {
    id: 'story_act1_q3_investor',
    scenarioId: 'act_1_startup',
    triggerQuarter: 3,
    speakerName: 'Dr. Maya Lin',
    speakerRole: 'Chief Fab Coach',
    speakerInitials: 'ML',
    speakerColor: '#06b6d4',
    transmissionTitle: 'Series-C Tape-Out Ultimatum',
    body: 'Chief, our lead venture partner just toured the cleanroom glass. They want proof we can either lock a conservative 14nm enterprise customer today or pour extra R&D into jumping straight toward 7nm.',
    fabipediaId: 'm5_learning_curve',
    choices: [
      {
        id: 'act1_cash_anchor',
        label: 'Sign Anchor 14nm Customer Contract',
        description: 'Secure immediate working capital and calm board nerves.',
        setsFlag: 'act1_anchor_deal',
        effectText: '+$42M Cash, +2.0% Market Share',
        cashDeltaM: 42,
        marketShareDelta: 2.0,
      },
      {
        id: 'act1_rd_moonshot',
        label: 'Double Down on 7nm Litho Sprint',
        description: 'Spend seed cash on mask test runs to leapfrog rivals.',
        setsFlag: 'act1_litho_sprint',
        effectText: '-$18M Cash, +26 R&D',
        cashDeltaM: -18,
        rdDelta: 26,
      },
    ],
  },
  {
    id: 'story_act1_q8_rival',
    scenarioId: 'act_1_startup',
    triggerQuarter: 8,
    speakerName: 'Marcus Lind',
    speakerRole: 'CEO, Lumen Photonics',
    speakerInitials: 'ML',
    speakerColor: '#a855f7',
    transmissionTitle: 'Optical Metrology Co-Development Offer',
    body: 'Word of your cleanroom ramp reached our labs. Let us trial our prototype laser defect scanners on your line—you get breakthrough yield analytics, or you can charge us a clean licensing fee.',
    fabipediaId: 'exp1_silicon_photonics',
    choices: [
      {
        id: 'act1_co_dev_optics',
        label: 'Install Prototype Laser Scanners',
        description: 'Build an early photonics alliance and harvest deep R&D telemetry.',
        setsFlag: 'allied_lumen_photonics',
        effectText: '+28 R&D, -3 Tension',
        rdDelta: 28,
        tensionDelta: -3,
      },
      {
        id: 'act1_charge_bay_fee',
        label: 'Charge Commercial Test-Bay Fee',
        description: 'Keep recipes walled off and pocket guaranteed cash.',
        setsFlag: 'independent_optics',
        effectText: '+$48M Cash, +1.5% Share',
        cashDeltaM: 48,
        marketShareDelta: 1.5,
      },
    ],
  },

  // Act II: The Strait & The Shadow War
  {
    id: 'story_act2_q4_minister',
    scenarioId: 'act_2_shadow',
    triggerQuarter: 4,
    speakerName: 'Minister Claire Duval',
    speakerRole: 'Atlantic Trade Ministry',
    speakerInitials: 'CD',
    speakerColor: '#3b82f6',
    transmissionTitle: 'Emergency Export Corridor Briefing',
    body: 'Three neighboring capitals are drafting retaliatory chip tariffs tonight. If you co-sign a transparent supply-chain ledger, I can shield your sub-7nm shipments—otherwise you can ride grey-zone spot pricing.',
    fabipediaId: 'm5_industrial_policy',
    choices: [
      {
        id: 'act2_open_ledger',
        label: 'Sign Transparent Corridor Accord',
        description: 'De-escalate tension and cement diplomatic trust across blocs.',
        setsFlag: 'act2_diplomat_path',
        effectText: '-$16M Audit Fee, -14 Tension, +12 R&D',
        cashDeltaM: -16,
        tensionDelta: -14,
        rdDelta: 12,
      },
      {
        id: 'act2_spot_arbitrage',
        label: 'Capture Spot-Market Margin Surge',
        description: 'Profit from panicked buyers before licensing locks close.',
        setsFlag: 'act2_hawk_path',
        effectText: '+$68M Cash, +10 Tension, +8 Audit Heat',
        cashDeltaM: 68,
        tensionDelta: 10,
        auditHeatDelta: 8,
      },
    ],
  },

  // Act III: Orbital Dawn
  {
    id: 'story_act3_q5_orbital',
    scenarioId: 'act_3_orbital',
    triggerQuarter: 5,
    speakerName: 'Cmdr. Diana Reid',
    speakerRole: 'Orbital Launch Director, Aegis Orbital',
    speakerInitials: 'DR',
    speakerColor: '#0ea5e9',
    transmissionTitle: 'Cislunar Heavy-Lift Manifest Lock',
    body: 'Two heavy-lift fairings just opened on our polar launch pad. Reserve a dedicated clean-room crystal experiment for zero-G boule growth, or sell the slot to defense telemetry buyers.',
    fabipediaId: 'space_microgravity',
    choices: [
      {
        id: 'act3_zero_g_manifest',
        label: 'Manifest Zero-G Silicon Furnace',
        description: 'Accelerate microgravity crystal & space compute research.',
        setsFlag: 'act3_space_pioneer',
        effectText: '-$28M Launch Slot, +42 R&D, +2.5% Share',
        cashDeltaM: -28,
        rdDelta: 42,
        marketShareDelta: 2.5,
      },
      {
        id: 'act3_defense_payload',
        label: 'Lease Slot to Trusted Defense Comms',
        description: 'Lock high-margin defense contracts with minimal launch risk.',
        setsFlag: 'act3_defense_contractor',
        effectText: '+$65M Cash, +5 Tension',
        cashDeltaM: 65,
        tensionDelta: 5,
      },
    ],
  },

  // Act IV: The Angstrom & Photonics Shift
  {
    id: 'story_act4_q2_copper_wall',
    scenarioId: 'act_4_photonics',
    triggerQuarter: 2,
    speakerName: 'Dr. Aris Patel',
    speakerRole: 'Silicon Photonics Architect',
    speakerInitials: 'AP',
    speakerColor: '#c084fc',
    transmissionTitle: 'The Copper Wall Crisis',
    body: 'Hyperscale datacenters just hit a thermal cliff—moving bits over copper traces now burns more watts than the compute cores themselves. How should our Alpine enclave lead the 1.0nm transition?',
    fabipediaId: 'exp1_copackaged_optics',
    choices: [
      {
        id: 'act4_open_optical_std',
        label: 'Publish Open Optical Interposer Spec',
        description: 'Rally cloud buyers around your 1.0nm waveguide standard.',
        setsFlag: 'act4_open_optics',
        effectText: '+35 R&D, +3.2% Share, -6 Tension',
        rdDelta: 35,
        marketShareDelta: 3.2,
        tensionDelta: -6,
      },
      {
        id: 'act4_proprietary_moat',
        label: 'Lock Proprietary Laser-Coupler Patents',
        description: 'Extract premium licensing margins from desperate AI clouds.',
        setsFlag: 'act4_patent_moat',
        effectText: '+$85M Cash, +16 R&D, +6 Tension',
        cashDeltaM: 85,
        rdDelta: 16,
        tensionDelta: 6,
      },
    ],
  },
  {
    id: 'story_act4_q8_robotics',
    scenarioId: 'act_4_photonics',
    triggerQuarter: 8,
    speakerName: 'Director Hana Kuroda',
    speakerRole: 'CEO, Synapse Robotics',
    speakerInitials: 'HK',
    speakerColor: '#10b981',
    transmissionTitle: 'Sovereign Autonomous Fleet Contract',
    body: 'Synapse Robotics needs 400,000 ultra-low-power Neuromorphic spiking brains for automated factory & logistics fleets—and we can outfit your cleanroom bays with zero-human wafer bots in exchange.',
    fabipediaId: 'exp1_autonomous_fab_bots',
    choices: [
      {
        id: 'act4_robot_swap',
        label: 'Accept Zero-Human Cleanroom Bot Retrofit',
        description: 'Boost R&D mastery and slash future cleanroom dust headaches.',
        setsFlag: 'act4_robotic_bays',
        effectText: '-$22M Integration, +44 R&D, +2.8% Share',
        cashDeltaM: -22,
        rdDelta: 44,
        marketShareDelta: 2.8,
      },
      {
        id: 'act4_cash_fleet_deal',
        label: 'Bill Full Commercial Margin on Fleet Chips',
        description: 'Maximize quarterly cashflow to bankroll Cryo-Quantum expansion.',
        setsFlag: 'act4_cash_fleet',
        effectText: '+$92M Cash, +2.0% Share',
        cashDeltaM: 92,
        marketShareDelta: 2.0,
      },
    ],
  },

  // Act V: Cislunar Quantum Horizon
  {
    id: 'story_act5_q2_regolith',
    scenarioId: 'act_5_quantum_lunar',
    triggerQuarter: 2,
    speakerName: 'Governor Tomas Silva',
    speakerRole: 'Cislunar Charter Authority',
    speakerInitials: 'TS',
    speakerColor: '#f59e0b',
    transmissionTitle: 'Lunar Helium Ridge Charter Vote',
    body: 'Earth trade blocs are debating who controls silicon refined from lunar regolith craters. Commit 15% of your cleanroom capacity to open scientific quantum relays, or assert private orbital foundry sovereignty.',
    fabipediaId: 'exp1_cislunar_treaty',
    choices: [
      {
        id: 'act5_open_charter',
        label: 'Endorse Open Cislunar Science Relay',
        description: 'Slash orbital treaty tension and unlock multi-bloc quantum grants.',
        setsFlag: 'act5_cislunar_treaty',
        effectText: '+$45M Grant, +38 R&D, -12 Tension',
        cashDeltaM: 45,
        rdDelta: 38,
        tensionDelta: -12,
      },
      {
        id: 'act5_sovereign_claim',
        label: 'Assert Private Vacuum Foundry Charter',
        description: 'Keep 100% of lunar crystal output for flagship 0.7nm margins.',
        setsFlag: 'act5_sovereign_lunar',
        effectText: '+$110M Pre-Orders, +4.0% Share, +11 Tension',
        cashDeltaM: 110,
        marketShareDelta: 4.0,
        tensionDelta: 11,
      },
    ],
  },
  {
    id: 'story_act5_q9_quantum_dawn',
    scenarioId: 'act_5_quantum_lunar',
    triggerQuarter: 9,
    speakerName: 'Dr. Elena Rostova',
    speakerRole: 'CEO, Helvetia Cryo-Systems',
    speakerInitials: 'ER',
    speakerColor: '#38bdf8',
    transmissionTitle: 'The 15-Milli-Kelvin Breakthrough',
    body: 'Our dilution cryo-loops just held 10,000 logical qubits coherent under lunar vacuum! Partner with Helvetia to co-ship the first 0.7nm Cryo-Quantum Hybrid Datacenter, or buy our IP outright.',
    fabipediaId: 'exp1_quantum_error_correction',
    choices: [
      {
        id: 'act5_helvetia_alliance',
        label: 'Form Alpine–Lunar Quantum Consortium',
        description: 'Unite cryogenic cooling expertise with lunar vacuum fabs.',
        setsFlag: 'act5_quantum_consortium',
        effectText: '+55 R&D, +3.5% Share, -8 Tension',
        rdDelta: 55,
        marketShareDelta: 3.5,
        tensionDelta: -8,
      },
      {
        id: 'act5_buy_cryo_ip',
        label: 'Acquire Exclusive Dilution-Loop License',
        description: 'Pay upfront to lock competitors out of sub-1nm quantum silicon.',
        setsFlag: 'act5_cryo_monopoly',
        effectText: '-$45M License, +68 R&D, +5.0% Share',
        cashDeltaM: -45,
        rdDelta: 68,
        marketShareDelta: 5.0,
      },
    ],
  },
];

export const STORY_BEAT_BY_ID: Record<string, StoryBeat> = Object.fromEntries(
  STORY_BEATS.map((b) => [b.id, b]),
);

export function findTriggeredStoryBeat(state: GameState): StoryBeat | null {
  if (!state.scenarioId || state.status !== 'playing') return null;
  for (const beat of STORY_BEATS) {
    if (beat.scenarioId !== state.scenarioId) continue;
    if (beat.triggerQuarter !== state.quarter) continue;
    if (state.seenStoryBeatIds.includes(beat.id)) continue;
    if (beat.requiresFlag && !state.storyFlags.includes(beat.requiresFlag)) continue;
    return beat;
  }
  return null;
}
