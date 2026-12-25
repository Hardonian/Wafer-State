# Changelog — Wafer State

All notable milestones leading to Release Candidate `v1.0.0-rc1`.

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
