# Wafer State

> Build a 3D semiconductor megafab, master real chip-yield physics, balance water, power, cooling & geopolitics, shrink to 1.4nm High-NA, and collect all 28 Fabipedia science cards. Zero ads, pure strategy.

*Wafer State* is an original-IP, 3D semiconductor fabrication and geopolitical strategy tycoon (*Civ meets Two Point Campus* with real fab physics). Designed to be warm, visual, and approachable for non-technical players while hiding an honest Murphy–Poisson defect-density simulation underneath.

**Zero ads. Zero energy timers. Zero real-company trademarks. Zero external CDN dependencies. 100% playable offline.**

---

## Highlights & Features

- **Real-Time 3D PBR Megafab Renderer (`src/render3d/`, Three.js ACES Filmic + `UnrealBloomPass`) + 2D Tactical Toggle:** 10 bespoke animated 3D buildings, real 3D tubular conduits, rising chiller steam, typhoon rain & wind sway, earthquake shake & sparks, brownout dimming, **Thermal Overlay Shader Mode**, animated freight shipping arcs, and **Space Era Orbital Skybox**.
- **Grand-Strategy Empire Systems:** 10 living AI mega-corps (*Formosa Foundry*, *Kestrel Silicon*, *Hana Semi*, *ByteForge Fab*, *Vanguard Litho*, *Nordic Minerals*, *NovaCore Compute*, *AetherMind*, *Ironcrest Defense*, *Aegis Orbital*), Covert Ops & Counter-Intel Honeytraps, Equity Stakes / Hostile Takeovers / Poison Pill & Sovereign Veto, Trusted Foundry Defense Clearance, Space & Orbital Compute Era (4th Tech Branch, 22 nodes total), 20 Named Characters, 8 Principal Scientists, 6 Compute Classes with live 4-tier Murphy–Poisson Die Binning, 8 Upstream Critical Materials, 3 Freight Transit Lanes, and 7 Backroom Shadow Deals.
- **56-Entry Collectible Fabipedia** across 6 tabs + **Unreal Engine 5 Portability Spec** ([docs/UE5_PORT_ARCHITECTURE.md](docs/UE5_PORT_ARCHITECTURE.md)).
- **Pure Deterministic Simulation Core (`src/sim/`):** Seeded Mulberry32 PRNG, zero DOM/React dependencies, FNV-1a state hashing for replay determinism, verified across **10,080 headless 40-quarter Monte Carlo campaigns** ([Balance Report](docs/BALANCE_REPORT.md)).
- **Real Murphy–Poisson Yield Physics:** Effective yield responds monotonically to node tier (`28nm → 14nm → 7nm → 5nm → 3nm → 2nm → 1.4nm High-NA`), ISO cleanroom class, thermal margin, Ultra-Pure Water adequacy, power stability, in-line E-beam metrology, engineer skill, and process maturity.
- **Warm, Jargon-Free Guidance:** Friendly building nicknames (*Laser Printer*, *Chip Spa*, *Mega Fan*, *Lego Stacker*, *Dust Zapper*, *Microscope Clinic*, *Brain Lab*, *Engineer Village*, *Power Heart*, *Trade Bridge*), live coaching from **Dr. Maya Lin (Chief Yield Officer)**, and `?` links into the **28-entry Collectible Fabipedia**.
- **Challenge Modes & Persistent Saves:**
  - **Foundry Campaign** (4 regions × 3 difficulty vibes + shareable seed codes like `WFR-2026-A7`)
  - **Daily Fab Challenge** (deterministic UTC `YYYY-MM-DD` seed + local high-score board)
  - **Ironman Embargo** (starts at Tension 65 + permanent tariff drag + rare-earth squeeze)
  - **Endless Sandbox** after Campaign Victory
  - **Versioned Save System (`v2`)** with `v1 → v2` migration guard, auto-save every quarter, persistent cross-run Fabipedia & 14 Achievements, and JSON Export/Import between desktop and Android.
- **Procedural Web Audio & Accessibility:** Zero-asset synthesized SFX (muted by default, toggle with `M`), colorblind-safe conduit shapes/dashes, `prefers-reduced-motion` support, full keyboard shortcuts, safe-area insets, and >=44px touch targets.

---

## Founding Corridors (Region Matrix)

| Region | Starting Capital | Core Strengths | Key Hazards |
| --- | ---: | --- | --- |
| **Pacific Island Hub** | $195M | +18% R&D speed, -10% defects, high starting talent (64) & 11% share | Quake/typhoon risk, higher tension drift (+1.25/qtr) |
| **Desert Subsidy Belt** | $265M | Huge cash grant, -12% build costs, +25% solar power | -22% UPW water yield, -20% cooling, frequent droughts |
| **Northern Hydro Grid** | $195M | +20% cooling, +18% UPW water, +16% hydro power, rare droughts | Lower starting talent (42), -12% freight market access, +10% build cost |
| **Atlantic Treaty Corridor** | $225M | Lowest tension growth (+0.45/qtr), +15% market access, +8% R&D | +12% upkeep & +8% construction cost |

---

## Tech Tree Summary (18 Nodes · 3 Branches)

- **Lithography & Nodes (6):** `14nm FinFET` → `7nm Multi-Patterning` → `5nm EUV` → `3nm Gate-All-Around` → `2nm Backside Power` → `1.4nm High-NA EUV` (also requires `Hybrid-Bond 3D Chiplets`).
- **Yield, Cooling & Physics (6):** `Closed-Loop UPW Reclaim` → `ISO-1 Laminar Airflow` → `Direct-to-Die Liquid Cooling` & `Carbon Nanotube Pellicles` → `AI Wafer Defect Analytics` & `Hybrid-Bond 3D Chiplets`.
- **Geopolitics & Supply (6):** `Industrial Fab Subsidies` → `Dual-Source Neon & Resists` → `Dedicated Clean Microgrid` & `Multilateral Silicon Accord` → `Global Engineer Fellowship` → `Trusted Foundry Alliance`.

---

## Controls & Keyboard Shortcuts

- **Click / Tap Tile:** Select building (Upgrade / Salvage) or place equipped building
- **Right-Drag (or Shift+Drag):** Orbit 3D camera · **Scroll:** Zoom
- `Space` — Next Quarter · `1–0` — Equip building · `T` — Tech Tree · `F` — Fabipedia · `M` — Mute/Unmute SFX · `Esc` — Close modal/drawer

---

## Local Development, Testing & Packaging

```bash
# Install dependencies
npm install

# Run live dev server
npm run dev

# Run unit tests + 10,080-game Monte Carlo balance soak
npm test

# TypeScript strict check + production offline bundle
npm run build
npm run preview
```

### Packaging Readiness (Android & Steam)
- **Android (Capacitor):** See `capacitor.config.ts` (`npm run build && npx cap sync android`).
- **Steam / Steam Deck (Tauri v2):** See `src-tauri/tauri.conf.json` (1280×800 target, strict offline CSP).
- **Store Listing & Privacy Dossier:** See [docs/STORE_READINESS.md](docs/STORE_READINESS.md).

---

## Fair Monetization Plan

- **Premium Buy-Once Release** ($9.99–$14.99 Steam / $4.99 Android) or free playable demo with single-unlock full campaign.
- **Strictly Zero:** No banner/interstitial ads, no stamina/energy timers, no loot boxes, no pay-to-boost yield consumables, and no player-tracking telemetry.
