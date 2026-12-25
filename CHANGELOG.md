# Changelog — Wafer State

All notable changes to *Wafer State* through the Gold Master `v1.0.0` release.

## [1.0.0] — Gold Master Release (2026-12-25)

### Simulation Physics, Economics & Balance
- **Coupled Fab Physics (`src/sim/yieldPhysics.ts`, `src/sim/kernel.ts`, `src/sim/engine.ts`):** Added uncooled adjacent hot-neighbor thermal bleed (`+8%` uncooled / `+2%` cooled) with bit-exact parity between the `1,904`-byte typed-array kernel (`SHARED_KERNEL_BUFFER`) and JS reference evaluator; added peak-load brownout droop (`powerRatio < 1.05` micro-sag, `< 1.0` scram throughput droop), node-scaled UPW rinse sensitivity, continuous 8-material purity coupling (`supplyChain.ts`), and packaging FOUP backpressure delivery lag.
- **Market Equilibrium, M&A Leverage & Anti-Snowball (`src/sim/skus.ts`, `src/sim/ma.ts`, `src/sim/backroom.ts`, `src/sim/engine.ts`):** Enforced macro interest-rate & active bridge-debt leverage spreads on hostile takeovers, matching distress + 10% liquidation spread on minority equity sales, upstream shortage spot-price spikes (`+58%` unhedged), per-class SKU cannibalization, progressive high-share `prominenceHeat`, and 3Q/5Q cooldowns + residual audit trails on NDA Hush / Non-Poach deals.
- **Asymmetric Regional Fairness (`src/sim/regions.ts`, `src/sim/balance.ts`):** Tuned all 4 core corridors (*Pacific Island Hub*, *Desert Subsidy Belt*, *Northern Hydro Grid*, *Atlantic Treaty Corridor*) to a **1.12x** Standard win-rate max/min ratio (`<= 1.25x` gate) across 12,000 simulated runs (Cozy `89.6%`, Standard `71.5%`, Mogul `33.9%`) and added a single `Recommended First Run` badge on *Atlantic Treaty Corridor*.

### Anti-Exploit Hardening & Save Security
- **Adversarial Fuzz & Conservation (`src/sim/save.ts`, `src/sim/mods.ts`, `src/sim/profile.ts`, `src/sim/contracts.ts`, `src/sim/espionage.ts`):** Blocked prototype-pollution keys (`__proto__`, `constructor`, `prototype`), out-of-order tech tampering, future timestamps, oversized payloads (`>1.5 MB` saves / `>250 KB` mod packs), WFS1 version/CRC32 tampering, double bridge-loan / double-event-resolve / double-contract-accept races, zero-stock ghost selling, negative/NaN/Infinity SKU bounds, mid-run Cozy/Golden Cleanroom leaderboard inflation, and Rollback 1Q XP farming via per-seed high-water marks.
- **Single-Source-of-Truth Contracts & Previews:** Unified `applyContractEvalResult()` and `previewEventChoiceDeltas()` so preview chips, HUD pills, Bottleneck Inspector scores, and post-resolve state deltas match identically.

### Turn Rhythm, 3D Living Fab & Fluidity
- **Pre-Commit End-Quarter Forecast Strip (`src/ui/BuildDock.tsx`, `src/sim/engine.ts`):** Added pre-turn projections for Cash delta, Power (`MW`), UPW (`ML/day`), Thermal (`W`), Yield `%`, Crisis Radar, Next Payoff telegraph, and actionable micro-decisions across Q1–Q40 (with clean signed-zero handling).
- **Zero-GC 3D Campus & Diegetic Crisis Lighting (`src/render3d/Campus3D.tsx`):** Eliminated per-frame `THREE.Object3D` / `Vector3` allocations, added live `previewBuildPlacement()` hover deltas (Synergy, MW, ML/day, W, Yield %, R&D), preserved 3D camera orbit/pan/zoom across `3D <-> 2D` toggles, and added brownout amber, thermal crimson, embargo blue-steel, and clean-batch gold lighting.
- **Chronicle 5s Time-Lapse Replay (`src/ui/ChronicleModal.tsx`, `src/ui/Sparkline.tsx`):** Added a skippable 5-second Time-Lapse Replay Scrubber synced to Valuation and Yield sparkline cursors.
- **Modal Stack & Re-Entrancy Fluidity (`src/ui/useModalAccessibility.ts`, `src/App.tsx`, `src/ui/*.tsx`):** Added synchronous `withTurnLock` / `stateRef` re-entrancy guards against rapid clicks and held `Space`/`Enter` repeats, unified Esc/backdrop/back-button focus restoration across all 10 dialogs/drawers (`FabipediaDrawer` at `z-[60]`), and responsive `320px–1920px` layout polish.

### Verification & Tooling
- **Automated Test Suites (`83/83` passing):** Added `exploits_fuzz.test.ts` (10,500+ randomized adversarial transitions + codec/M&A/backroom/leaderboard proofs), `consistency.test.ts` (12 single-source-of-truth & zero-dead-link/zero-orphan Fabipedia checks), `soak.test.ts` (12,000-game 4x3x5 Monte Carlo soak), and `scripts/e2e-gold-chaos.mjs` (Playwright Chaos E2E across `1440x900`, `390x844`, and `320x568` + 15 restarts + corrupt `localStorage` recovery).
- **Bundle Budget Optimization (`vite.config.ts`):** Split static story/expansion data cleanly into `game-data` with zero circular chunk warnings (`sim-engine` at `79.07 KiB / 82 KiB` gzip; total `457.43 KiB` gzip; `0` external CDNs; `0` `npm audit --production` vulnerabilities).

---

*For pre-1.0.0 milestone history (Milestones 1–9 / `v0.1.0` through `v1.1.0-exp1`), see [docs/release/CHANGELOG.md](docs/release/CHANGELOG.md).*
