# Wafer State — Monte Carlo Balance Report

## Methodology

The deterministic simulation core (`src/sim/`) was audited using an automated headless Monte Carlo soak (`src/sim/__tests__/soak.test.ts`):

- **Sample Size:** **10,080** complete 40-quarter campaigns (4 regions × 3 difficulty vibes × 3 distinct bot policies × 280 deterministic seeds per cell).
- **Bot Policies Tested:**
  1. **Balanced:** Prioritizes utility safety margins, cleanroom/metrology yield upgrades, R&D cadence, and selective tension management.
  2. **Greedy Node-Rusher:** Races down the lithography node branch (`14nm → 2nm`) while under-investing in cleanroom dust control, metrology, and diplomatic choices.
  3. **Diplomacy / Defensive:** Invests early in Trade Bridges, Dual-Source supply resilience, and treaties while scaling litho lines more conservatively.
- **Hard Invariants Checked on Every Single Run:**
  - Zero `NaN` or `Infinity` values across cash, yield %, tension, market share, and R&D.
  - Tension bounded strictly within `[0, 100]`, yield bounded strictly within `[0, 100]`.
  - Zero infinite loops or impossible event deadlocks (every campaign terminates cleanly in `won`, `lost_bankrupt`, `lost_embargo`, or `lost_timeout`).

---

## Baseline (Before Tuning) vs. Release Candidate (After Tuning)

### Overall & Strategy Differentiation

| Metric | Baseline (Before) | Tuned RC (After) | Assessment |
| --- | ---: | ---: | --- |
| Total Headless Campaigns | 10,080 | **10,080** | 0 crashes, 0 NaN/Infinity |
| Overall Win Rate | 73.8% | **61.8%** | Healthy non-trivial win/loss spread |
| **Balanced** Policy Win Rate | 100.0% | **89.9%** | Rewarding mastery without auto-win on Mogul |
| **Diplomacy / Defensive** Win Rate | 97.1% | **81.5%** | Viable alternative strategic path |
| **Greedy Node-Rusher** Win Rate | 24.5% | **13.9%** | Neglecting yield physics & tension is decisively punished |

### Difficulty Curve

| Difficulty Vibe | Baseline (Before) | Tuned RC (After) | Assessment |
| --- | ---: | ---: | --- |
| **Cozy Sandbox** | 76.0% | **75.7%** | Welcoming, relaxed learning loop |
| **Standard** | 75.0% | **71.3%** | Balanced strategic tension |
| **Mogul** | 70.5% | **38.2%** | Sharp escalation requiring tight cash, yield & embargo play |

### Regional Parity (Target: No Region > 2× Another)

| Founding Corridor | Baseline Win % | Tuned RC Win % | RC Bankruptcies | RC Embargoes | RC Timeouts |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Pacific Island Hub** | 66.9% | **67.0%** | 0 | 17 | 815 |
| **Northern Hydro Grid** | 97.8% | **65.4%** | 627 | 0 | 245 |
| **Atlantic Treaty Corridor** | 66.7% | **61.2%** | 179 | 86 | 712 |
| **Desert Subsidy Belt** | 64.0% | **53.5%** | 406 | 143 | 624 |
| **Max / Min Region Ratio** | 1.53× (skewed) | **1.25×** | — | — | — |

---

## Key Surgical Adjustments Applied

1. **Northern Hydro Grid (`src/sim/regions.ts`):** Baseline combined `+30%` cooling, `+28%` UPW, `+22%` power, `-8%` upkeep, and `-6%` defect density, causing an outlier `97.8%` win rate even under greedy play. Trimmed utility bonuses to `+20%` cooling / `+18%` UPW / `+16%` power, removed the free defect bonus, and priced in authentic Arctic logistics (`+10%` build cost, `-12%` market access, `-10%` early R&D). Win rate normalized from `97.8% → 65.4%`.
2. **Difficulty Spread (`src/sim/balance.ts`):** Tightened **Mogul** (`0.78×` starting cash, `0.80×` revenue, `1.26×` upkeep, `1.65×` tension drift, `1.28×` defect density, `0.84×` R&D) and nudged **Standard** slightly tighter while keeping **Cozy Sandbox** forgiving (`75.7%`). Mogul dropped from `70.5% → 38.2%`, delivering genuine high-stakes replayability.

---

## Milestone 8 (v1.0.0-rc1 Final Ship-Gate Calibration — Full Autonomous Rival AI + Macro Economy + Packed Kernel)

After adding Autonomous Rival AI, Macro-Economy bull/bust cycles, GPU Die-Binning, Logistics, and the packed `1,904`-byte typed-array campus kernel (`src/sim/kernel.ts`), Standard drifted upward to `81.1%` in Milestone 7. Final RC1 calibration re-centered Standard cleanly between Cozy and Mogul while tightening regional max/min parity to `1.20×` (`<= 1.4×` gate) and cutting 10,080-game runtime nearly in half (`~30s → 14.4s`, `1.43 ms/run`):

| Category | Pre-M8 (M7) | Final RC1 (M8) | Ship-Gate Band | Status |
| --- | ---: | ---: | --- | --- |
| **Cozy Sandbox** | 86.9% | **87.3%** | 84% – 90% | PASS |
| **Standard** | 81.1% | **69.9%** | 64% – 72% | PASS |
| **Mogul** | 32.3% | **37.2%** | 28% – 38% | PASS |
| **Pacific Island Hub** | 76.4% | **71.4%** | — | 171 bankrupt / 162 embargo / 387 timeout |
| **Northern Hydro Grid** | 65.8% | **64.1%** | — | 654 bankrupt / 8 embargo / 242 timeout |
| **Atlantic Treaty Corridor** | 68.3% | **63.9%** | — | 306 bankrupt / 91 embargo / 513 timeout |
| **Desert Subsidy Belt** | 56.6% | **59.7%** | — | 223 bankrupt / 288 embargo / 505 timeout |
| **Max / Min Region Ratio** | 1.35× | **1.20×** | <= 1.40× | PASS |
| **Balanced / Diplomacy / Greedy** | 88.3% / 76.5% / 35.5% | **91.7% / 74.2% / 28.4%** | Balanced > Greedy | PASS |
| **Numerical Integrity (10,080 runs)** | 0 NaN/crash | **0 NaN / 0 Infinity / 0 crashes** | 0 defects | PASS |
