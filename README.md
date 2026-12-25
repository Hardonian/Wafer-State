# WAFER STATE

![Wafer State — Semiconductor Grand-Strategy Tycoon Cover Art](docs/media/cover-hero.jpg)

## 3D Semiconductor Fabrication, City-Scale Megafab & Geopolitical Grand-Strategy Tycoon

*Civ meets SimCity & Two Point Campus — powered by real Murphy–Poisson fab physics.*

`v1.0.0 Gold Master + Exp 1: Frontier Horizons` · `100% Offline` · `Zero Ads / Trackers` · `83/83 Tests (12,000+ Soak & 10k+ Fuzz Runs)` · `92 Fabipedia Cards`

---

> **Store Blurb (204 chars):** Build a 3D semiconductor megafab metropolis, master real chip-yield physics, outsmart rival empires on a global atlas, shrink to 0.7nm, and collect 92 Fabipedia science cards. Zero ads, pure strategy.

*Wafer State* is a 100% original-IP semiconductor fabrication and geopolitical grand-strategy tycoon built with TypeScript, React, Three.js WebGL2, and a deterministic typed-array simulation kernel. Warm, readable, and welcoming for non-technical players — with plain-English building nicknames (*Laser Printer*, *Chip Spa*, *Mega Fan*, *Dust Zapper*), live coaching from **Dr. Maya Lin**, and instant `?` links into the **92-entry collectible Fabipedia** — while running authentic chipmaking physics underneath.

**Zero ads. Zero energy timers. Zero real-company trademarks. Zero external CDN dependencies. 100% playable offline on Web/PWA, Steam (Tauri), and Android (Capacitor).**

---

## In-Engine Visual Gallery

*Every screenshot below is a live WebGL2 & UI capture rendered directly from the production build (`dist/`).*

| Fullscreen Photo Mode (`Photo`) | Metropolis, Clean-Batch Gold & Forecast Strip (`3D`) |
| :---: | :---: |
| ![Fullscreen Photo Mode 3D Pacific Neon Harbor Megafab](docs/media/render-07-photo-mode-megafab.png) | ![3D Pacific Neon Harbor Metropolis & Megafab with End-Quarter Forecast Strip](docs/media/render-01-metropolis-3d.png) |
| **Clean Photo Mode Hero View (`Photo`)** — HUD-free 3D skyline, elevated 3-car Maglev Express, blooming EUV laser domes, iridescent 3D conduits, and live commuter highways. | **3D Metropolis & End-Quarter Forecast Strip** — Coupled Murphy–Poisson HUD, Victory Goals (`2nm` / `81.1%` yield / `61.3%` share), and pre-commit Cash, MW, UPW & Crisis Radar projections. |
| **Northern Hydro Boreal Aurora + Thermal Shader (`Heat`)** | **Desert Solar Arcology + Live Ghost Synergy Preview** |
| ![Northern Hydro Boreal Aurora with Live Thermal Overlay Shader](docs/media/render-08-aurora-hydro-3d.png) | ![Desert Solar Arcology with Live Ghost Placement Synergy Arcs & Deltas](docs/media/render-09-desert-solar-synergy.png) |
| Dual Boreal Aurora ribbons over snowy hydroelectric skyscrapers paired with the live **Thermal Overlay (`Heat`)** shader (`91.3%` yield, cool cyan chillers flanking hot EUV bays). | Interactive **Ghost Synergy Arcs** & exact pre-build net delta tooltip (`MW`, `ML/day`, `Thermal W`, `Yield %`, `R&D`) over desert sandstone mesas & solar skyline. |
| **Act V: Lunar Helium Ridge Colony & Earthrise (`Exp 1`)** | **Executive Chronicle & 5-Second Time-Lapse Replay (`C`)** |
| ![Act V Lunar Helium Ridge Pressurized Colony & Earthrise](docs/media/render-03-lunar-cityscape.png) | ![Executive Chronicle with 5-Second Time-Lapse Replay Scrubber](docs/media/render-10-chronicle-replay.png) |
| Pressurized geodesic domes, electromagnetic Mass Driver rail, crater rims, glowing Earthrise globe, and high-yield (`83.2%`) Sub-1nm frontier infrastructure. | Skippable **5-second Quarter Time-Lapse Replay Scrubber** synced directly to `$6B+` Valuation and Yield sparklines alongside global rival comparisons. |
| **Global Silicon Atlas & Cislunar Map (`W`)** | **Silicon Lineup & 5-Tier Die-Binning Matrix** |
| ![Civilization-Style Global Silicon Atlas & Cislunar Map](docs/media/render-02-world-map.png) | ![Silicon SKU Designer, Bottleneck Inspector & Die-Binning Matrix](docs/media/render-04-bottleneck-diebin.png) |
| Interactive hex-grid world cartography, 4 strategic lenses (*Strategic*, *Trade Routes*, *Tension Heat*, *Rival Empires*), animated freight arcs, and corridor dossiers. | Design 10 compute classes (AI Super-Engines to Qubit Co-Processors) with instant Bottleneck Inspector reviews and realistic die-harvest binning. |
| **30-Node, 5-Branch Tech Tree** | **Mobile Portrait & Steam Deck Ready (`390×844`)** |
| ![30-Node 5-Branch Tech Tree including Frontier Horizons](docs/media/render-05-techtree-frontier.png) | ![Responsive 390x844 Mobile Portrait Layout](docs/media/render-06-mobile-portrait.png) |
| Shrink from `28nm` down to `1.4nm High-NA`, `1.0nm Photonics`, and `0.7nm Cryo-Quantum`, plus Space & Orbital Compute branches. | Zero horizontal overflow across `320px–1920px`, adaptive HUD, End-Quarter Forecast Strip, pinch-zoom 3D camera, and touch targets. |

---

## Core Systems & Features

### 1. Real-Time 3D SimCity Metropolis + PBR Megafab (`src/render/`, `src/render3d/`)

- **Three.js WebGL2 + ACES Filmic + Selective `UnrealBloomPass`** with dynamic Low / Balanced / High quality presets, WebGL context-loss recovery, and instant **2D Tactical Blueprint** fallback toggle.
- **6 Distinct Surrounding 3D Cityscapes & Biomes:** Neon harbor skyscrapers & port cranes (*Pacific*), solar arcology skyline & sandstone mesas (*Desert*), eco-metropolis & dual Boreal Aurora (*Hydro*), financial skyline (*Atlantic*), snow-capped peaks (*Alpine Quantum*), and pressurized geodesic domes + Mass Driver + Earthrise (*Lunar Ridge*).
- **Living Transit & Campus Motion:** Instanced perimeter highway traffic, elevated 3-car **Maglev Express**, 10 multi-tier animated cleanroom structures (iridescent silicon wafers, sweeping EUV lasers, spinning chiller fans with rising steam), spring-bounce build pop-ins, shockwave rings, hover synergy arcs, **Thermal Overlay Shader Mode**, Photo Mode PNG export, and dynamic Weather (Typhoon rain, Quake shake, Brownout flicker, Space skybox).

### 2. Civilization-Style Global Atlas & Grand-Strategy Empire (`src/ui/WorldMapModal.tsx`, `src/sim/`)

- **Interactive Global & Cislunar Hex Atlas (`W`):** Inspect all 6 corridors, switch between *Strategic*, *Trade Routes*, *Tension Heat*, and *Rival Empires* lenses, and swap Air / Ocean / Secure Rail freight corridors live.
- **15 Autonomous IP-Safe Mega-Corps** across Foundries, Optics/Supply, AI Cloud Buyers, Defense, Space, and Frontier Quantum — driven by strategic AI doctrines (`Cost Leader`, `Leading-Edge Pursuer`, `Vertical Monopolist`, `Patent Litigant`, `Defense Hawk`, `Aggressive Acquirer`).
- **Full Semiconductor Value Chain:**
  - **24 Named Characters & 10 Recruitable Scientists** (affinity, leverage, summits, burnouts, Open Paper vs. Trade Secret policies).
  - **10 Hardware Compute Classes & 5-Tier Die-Binning** (`Flagship 100%` → `Pro 85%` → `Mainstream 65%` → `Budget 45%` → `Scrap`) with live **Bottleneck Inspector**.
  - **8 Coupled Upstream Materials & 3 Freight Transit Lanes** (dual-sourcing, strategic stockpiles, long-term offtake contracts, vertical integration).
  - **Espionage, M&A & Shadow Diplomacy:** Covert ops, Counter-Intel Honeytraps, Equity Stakes, Hostile Takeovers, Poison Pill / Sovereign Veto, 7 Backroom Deals with Audit Heat exposure, Trusted Foundry Defense Clearance, and Orbital Launch Windows.
  - **Macro-Economy Cycles & World Wire:** Bullwhip demand waves, interest rates, sovereign subsidies, and quarter-ahead forecasts.

### 3. Deterministic Packed Simulation Kernel & Binary Replays (`src/sim/kernel.ts`)

- **Pure, UI-Free Simulation Core:** Seeded Mulberry32 PRNG, **1,904-byte packed TypedArray kernel** (`Float32Array`/`Uint16Array`/`Uint8Array`, `1.22×` benchmark speedup, zero GC churn), bit-exact JS parity, and FNV-1a deterministic state hashing (`P` Dev Perf HUD).
- **Versioned Saves (`v1 → v6`) + `WFS1` CRC32 Binary Replay Codec:** Automatic rolling pre-crisis/yearly backup slots, tamper-checked `WFS1:` Base64 binary export/import, instant multi-quarter rollback ring, and cross-run persistent Fabipedia + 14 Achievements.

### 4. Story Campaign, Scenarios, Expansion Packs & Safe JSON Mods

- **5-Act Story Campaign** (Acts I–III Core + Acts IV–V *Frontier Horizons*) with branching narrative Story Transmissions (`StoryBeatModal`).
- **9 Bite-Sized Challenge Scenarios** with Bronze/Silver/Gold medals, plus **Daily Fab Challenge** (deterministic UTC `YYYY-MM-DD` seed), **Ironman Embargo**, and **Endless Sandbox**.
- **Modular Expansion Registry** (toggle *Expansion 1: Frontier Horizons* right in Setup) + **Safe Sandboxed JSON Mod Loader** (strict schema validation, zero `eval`, zero external URLs — see [docs/MODDING.md](docs/MODDING.md)).
- **92-Entry Collectible Fabipedia** with plain-English analogies, real semiconductor physics, game rules, and real-world facts — localized across `en`, `es`, `ja`, and `zh` scaffolding (`159` verified keys).

---

## Founding & Frontier Corridors (6-Region Matrix)

| Region | Tier | Starting Capital | Core Strengths | Key Hazards |
| --- | --- | ---: | --- | --- |
| **Pacific Island Hub** | Core | $195M | +18% R&D speed, −10% defects, high talent (64) & 11% share | Quake/typhoon risk, elevated tension drift (+1.25/qtr) |
| **Desert Subsidy Belt** | Core | $265M | Huge CapEx grant, −12% build cost, +25% solar power | −22% UPW water yield, −20% cooling, frequent droughts |
| **Northern Hydro Grid** | Core | $195M | +20% cooling, +18% UPW water, +16% hydro power, rare droughts | Lower starting talent (42), −12% freight access, +10% build cost |
| **Atlantic Treaty Corridor** | Core | $225M | Lowest tension drift (+0.45/qtr), +15% market access, +8% R&D | +12% upkeep & +8% construction cost |
| **Alpine Quantum Valley** | Exp 1 | $230M | +28% cooling, +22% R&D, +14% UPW, lowest tension (+0.35/qtr) | +18% build cost, +14% upkeep, high altitude logistics |
| **Lunar Helium Ridge** | Exp 1 | $285M | Hard-vacuum −30% defects, +26% orbital power, +32% R&D | Brutal −38% water & −24% radiative cooling, +30% build cost |

---

## Tech Tree Summary (30 Nodes · 5 Branches)

- **Lithography & Nodes (6):** `14nm FinFET` → `7nm Multi-Patterning` → `5nm EUV` → `3nm Gate-All-Around` → `2nm Backside Power` → `1.4nm High-NA EUV`
- **Yield, Cooling & Physics (6):** `Closed-Loop UPW Reclaim` → `ISO-1 Laminar Airflow` → `Direct-to-Die Liquid Cooling` & `Carbon Nanotube Pellicles` → `AI Wafer Defect Analytics` & `Hybrid-Bond 3D Chiplets`
- **Geopolitics & Supply (6):** `Industrial Fab Subsidies` → `Dual-Source Neon & Resists` → `Dedicated Clean Microgrid` & `Multilateral Silicon Accord` → `Global Engineer Fellowship` → `Trusted Foundry Alliance`
- **Space & Orbital Era (4):** `LEO Satellite Silicon` → `Rad-Hard Laser Comms` → `Microgravity Crystal Growth` → `Orbital AI Datacenter`
- **Frontier Horizons — Exp 1 (8):** `Silicon Photonics Waveguides (1.0nm)`, `Co-Packaged Optical Switches`, `Neuromorphic Spiking Arrays`, `Dilution Cryo-Quantum Core (0.7nm)`, `Autonomous Cleanroom Swarm`, `Lunar Regolith Silicon Refining`, `Quantum Error-Correcting Interposer`, `Cislunar Mass-Driver Logistics`

---

## Controls, Accessibility & Steam Deck Support

- **Mouse / Touch:** Click/Tap tile to build or inspect · Right-Drag / Shift-Drag to Orbit 3D · Middle/Alt-Drag to Pan · Scroll / Pinch to Zoom.
- **Keyboard Shortcuts:** `Space` Next Quarter · `W` World Map · `G` Grand Strategy Empire · `T` Tech Tree · `F` Fabipedia · `C` Executive Chronicle · `P` Kernel Perf & Checksum HUD · `1–0` Equip Building · `M` Mute/Unmute · `Esc` Close Drawer / Photo Mode.
- **Steam Deck / Gamepad:** Left Stick / D-Pad Pan · Right Stick Orbit · Triggers Zoom · `A` Advance Quarter · `B` Close Overlay · `X`/`Y` Tech & Empire · `LB`/`RB` Cycle Build Tool.
- **WCAG 2.2 AA Accessibility:** Colorblind-Safe Icons & conduit patterns, Reduced Motion mode, High-Contrast HUD, 90%–125% Text Scale slider, and procedural Web Audio sliders (Master / SFX / Ambience).

---

## Local Development, Verification Gate & Packaging

```bash
# Install dependencies
npm install

# Launch local dev server
npm run dev

# Full Gold Master verification gate (typecheck + 83 Vitest tests / 12k soak & 10k+ fuzz + production build + gzip budget check)
npm run verify:release

# Automated Playwright E2E + Chaos stress suites (1440x900 desktop, 390x844 mobile & 320x568 compact)
npm run e2e:gold
npm run e2e

# Regenerate in-engine showcase renders in docs/media/
npm run capture:media

# Preview production offline bundle locally
npm run preview
```

### Architecture, Roadmap & Release Documentation

- **Gold Master Sign-Off & Benchmark REA:** [GOLD_MASTER_SIGNOFF.md](GOLD_MASTER_SIGNOFF.md) · [docs/DESIGN_BENCHMARK_REA.md](docs/DESIGN_BENCHMARK_REA.md) · [CHANGELOG.md](CHANGELOG.md)
- **Year-1 Content & Expansion Roadmap:** [docs/CONTENT_ROADMAP.md](docs/CONTENT_ROADMAP.md)
- **Monte Carlo Balance Report (10,080+ Core Soak):** [docs/BALANCE_REPORT.md](docs/BALANCE_REPORT.md)
- **Safe JSON Modding Guide & Example Pack:** [docs/MODDING.md](docs/MODDING.md) · [docs/examples/example_scenario.json](docs/examples/example_scenario.json)
- **Unreal Engine 5 Portability Architecture Spec:** [docs/UE5_PORT_ARCHITECTURE.md](docs/UE5_PORT_ARCHITECTURE.md)
- **Launch Kit & Platform Checklists:** [Pre-1.0 History](docs/release/CHANGELOG.md) · [STEAM_CHECKLIST.md](docs/release/STEAM_CHECKLIST.md) · [PLAY_STORE_CHECKLIST.md](docs/release/PLAY_STORE_CHECKLIST.md) · [PRESS_KIT.md](docs/release/PRESS_KIT.md) · [PRIVACY_POLICY.md](docs/release/PRIVACY_POLICY.md) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

### Platform Packaging Scaffolds

- **Steam / Steam Deck (Tauri v2):** Configured in `src-tauri/tauri.conf.json` (1280×800 verified layout, strict offline CSP).
- **Android (Capacitor):** Configured in `capacitor.config.ts` (`npm run build && npx cap sync android`).
- **Web / PWA Demo:** Ships with `public/manifest.webmanifest` and offline cache worker `public/sw.js`.

---

## Fair Monetization & Zero-Tracking Pledge

- **Buy-Once Premium Release** ($9.99–$14.99 Steam / $4.99 Android) or free playable web demo with optional one-time full unlock.
- **Strictly Zero:** No ads, no energy/stamina timers, no loot boxes, no pay-to-boost yield consumables, and zero analytics or telemetry phone-home.
