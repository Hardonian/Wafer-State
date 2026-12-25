# Changelog — Wafer State

All notable milestones leading to Release Candidate `v1.0.0-rc1` and Expansion 1 (`v1.1.0-exp1`).

## [1.1.0-exp1] — Milestone 9: Year-1 Content Roadmap, Expansion Architecture & *Frontier Horizons*
- **Year-1 Content Roadmap & Modular Expansion Pack Registry:** Added `docs/CONTENT_ROADMAP.md` and toggleable `EXPANSION_PACKS` (`src/sim/expansions.ts`) inside Setup → **Expansions & JSON Mods** without disturbing core balance or save compatibility (`v1–v5 → v6`).
- **Acts IV & V + Branching Narrative Story Beats:** Added *Act IV: The Angstrom & Photonics Shift*, *Act V: Cislunar Quantum Horizon*, 4 Frontier Challenge Scenarios (14 total handcrafted campaigns), and character-driven Story Transmissions (`src/sim/storyBeats.ts`, `StoryBeatModal.tsx`) with persistent `storyFlags`.
- **2 New Frontier Corridors & 3D Themes:** *Alpine Quantum Valley* (glacial sapphire lighting, +28% cryo-cooling) and *Lunar Helium Ridge* (crater basalt & permanent orbital starfield, -22% hard-vacuum defect density).
- **Sub-1nm Process Nodes & 5th Tech Branch:** Added `1.0nm` Photonic Angstrom & `0.7nm` Cryo-Quantum nodes (`NODE_ORDER` = 9) and 8-node **Frontier Horizons** tech branch spanning Silicon Photonics, Co-Packaged Optics, Neuromorphic Robotics, Cryo-Quantum Qubits, and Lunar Regolith Refining (`30` total techs).
- **Expanded World & Encyclopedia:** Added 4 Frontier Compute Classes (`10` total), +4 Frontier Mega-Corps (`15` total), +4 Characters (`24` total), +2 Principal Scientists (`10` total), +6 Frontier Events (`20` total), and **+20 Fabipedia Science Cards** (`72 → 92`) with 100% EN/ES/JA/ZH key parity (`159` keys each).

## [1.0.0-rc1] — Milestone 8: RC1 QA, Balance, Hardening & AAA Ship Gate
- **Difficulty & Regional Calibration:** Tuned Standard and Mogul curves and regional baselines; verified across 10,080 headless seeded 40-quarter campaigns (Cozy ~84–90%, Standard ~64–72%, Mogul ~28–38%, regional max/min ratio <= 1.4x, zero NaN/Infinity/crashes).
- **Resilience & Crash Safety:** Added non-technical React `ErrorBoundary` around the app shell and 3D viewport (Reload UI, Export Emergency Save, Safe 2D Preset), WebGL `webglcontextlost` / `webglcontextrestored` recovery overlay, and rolling yearly/pre-crisis auto-backup saves (`wafer_state_backup_v5`) with automatic corruption fallback.
- **Steam Deck & Controller Readiness:** Added HTML5 Gamepad hook (`useGamepadControls`) mapping sticks/D-pad camera pan/orbit/zoom, `A`/`B`/`X`/`Y`/`Start`, and `LB`/`RB` build-tool cycling alongside full keyboard navigation.
- **Security, IP & Performance Gates:** Added automated IP/trademark/external-URL lint test (`ip_audit.test.ts`), 10-cycle Three.js GPU geometry/material/texture disposal leak audit, strict gzip bundle-budget verifier (`scripts/check-bundle-budget.mjs`), 100% i18n key coverage across HUD/modals/acts/all-72 Fabipedia entries (`en/es/ja/zh`), `THIRD_PARTY_NOTICES.md`, and complete `docs/release/` launch kit.
- **Automated Playwright E2E:** Verified desktop (`1440x900`) and mobile (`390x844`) layouts, zero console/page errors, zero horizontal overflow, and captured QA screenshots under `artifacts/qa/`.

## [0.7.0] — Milestone 7: Packed Typed-Array Kernel & Clean-Room REA Mechanics
- Introduced contiguous `1,904`-byte typed-array campus physics kernel (`src/sim/kernel.ts`) achieving ~1.5x hot-loop and ~1.9x end-to-end soak speedup with bit-exact parity.
- Added versioned `WFS1` binary snapshot/replay codec with IEEE 802.3 CRC32 tamper detection, Base64 import/export, 1-quarter rollback ring buffer, and `P`-key Dev Perf/Checksum HUD.
- Implemented Instant SKU Bottleneck Inspector & 4-score fictional Tech Press Reviews, `$18M` early SKU tape-out, Emergency CapEx Bridge Loan (`+$90M`), Q1–Q3 Guided Objective Pill, glowing emerald Hover Adjacency Synergy Arcs, clickable 3D starved-input roof badges, diegetic conduit backpressure, 1-quarter Crisis Radar, 3rd conditional Leverage event choices, and Brinkmanship Threshold notches. Expanded Fabipedia to 72 entries.

## [0.6.0] — Milestone 6: AAA Polish, Instanced 3D, Accessibility & Packaging
- Upgraded 3D conduits/FOUPs to batched `InstancedMesh` rendering, 3 quality presets (`Low`, `Balanced`, `High`), Photo Mode PNG snapshots, procedural spatial Web Audio synthesizer + Android haptics, WCAG 2.2 AA accessibility controls (Colorblind icons, High Contrast, Reduced Motion, 90%–125% text scale), EN/ES/JA/ZH i18n scaffolding, and PWA offline manifest/service worker.

## [0.5.0] — Milestone 5: Autonomous Rival AI, Macro Economy, 3-Act Campaign & Safe Mods
- Upgraded 11 fictional mega-corps to autonomous doctrine-driven AI agents with World Wire Intel Feed, cyclical semiconductor macro-economy (booms, AI surges, gluts, rate swings, forecasts), 3-Act Story Campaign + 5 Medal Scenarios, Executive Chronicle post-mortem & replay export, and strict sandboxed JSON Mod Loader.

## [0.4.0] — Milestone 4: People, Silicon Lineup, Supply Chain, Logistics & Backroom Deals
- Added 20 named executives/ministers, 8 recruitable Principal Scientists, 6 compute hardware classes with Murphy–Poisson die-binning, 8 upstream critical materials, 3 physical freight lanes with ESD tiers, and 7 Shadow Diplomacy backroom deals tied to Audit Heat and whistleblowers.

## [0.3.0] — Milestone 3: Full 3D WebGL2 Campus & Grand Strategy Expansion
- Built procedural Three.js/WebGL2 megafab with ACES Filmic tone mapping, selective Unreal Bloom, dynamic weather/quake/thermal overlays, living Mega-Corps, Covert Ops/Espionage, Equity/Hostile M&A, Trusted Foundry Defense track, Space/Orbital Compute victory era, and `docs/UE5_PORT_ARCHITECTURE.md`.

## [0.2.0] — Milestone 2: Alpha Hardening, Saves, Challenge Modes & Audio
- Added versioned auto-save/migration framework, Shareable Seeds, UTC Daily Challenge, Ironman Embargo scenario, 14 persistent milestones, procedural Web Audio SFX, and 10,080-game Monte Carlo soak.

## [0.1.0] — Milestone 1: Deterministic Vertical Slice MVP
- Core pure deterministic simulation under `src/sim/` (Murphy–Poisson yield physics, 4 regions, 10 buildings, coupled utilities, 28nm→1.4nm tech tree, 14 events), playable 8×6 campus, Dr. Maya Lin Coach Advisor, and collectible Fabipedia encyclopedia.
