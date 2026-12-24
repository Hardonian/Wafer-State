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
