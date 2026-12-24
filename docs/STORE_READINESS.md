# Wafer State — Store Readiness & Packaging Dossier

## 1. Exact Store Short Description (204 Characters)

> Build a 3D semiconductor megafab, master real chip-yield physics, balance water, power, cooling & geopolitics, shrink to 1.4nm High-NA, and collect all 28 Fabipedia science cards. Zero ads, pure strategy.

*(Length verification: 204 characters including spaces and punctuation. Zero third-party trademarks.)*

---

## 2. Full Store Listing Copy (Steam & Google Play)

**Run the most complex factories on Earth—no PhD required.**

*Wafer State* blends the cozy accessibility of modern campus management sims with real semiconductor fabrication physics and high-stakes geopolitical strategy. Choose one of four distinct founding corridors, lay out your 3D cleanroom campus, balance megawatts, Ultra-Pure Water, cryogenic cooling, and 3D chiplet packaging, and race from 28nm workhorse silicon down to 1.4nm High-NA EUV within 40 quarters.

### Highlights
- **Real-Time 3D Megafab Campus + Instant 2D Tactical Mode:** Watch EUV lasers scan spinning silicon wafers, chiller turbines whirl, cyan UPW pipes pulse, and overhead FOUP wafer pods glide along cleanroom rails—with isometric, low cinematic, and top-down camera angles.
- **Authentic Murphy–Poisson Yield Physics:** Shrink nodes cleanly by balancing ISO-1 cleanroom air, thermal headroom, Ultra-Pure Water, in-line E-beam metrology, and workforce mastery. Every bottleneck is explained in plain English by Chief Yield Officer Dr. Maya Lin.
- **4 Distinct Regional Corridors:** Pacific Island Hub, Desert Subsidy Belt, Northern Hydro Grid, and Atlantic Treaty Corridor—each with unique grants, utility profiles, and hazard curves.
- **18-Node, 3-Branch Tech Tree & 14 Geopolitical Events:** Navigate quakes, typhoons, basin droughts, rare-earth embargoes, CHIPS-style grants, and hyperscaler rush orders with immediate and delayed consequences.
- **Collectible 28-Entry Fabipedia:** Tap `?` on any building, tech, region, or crisis to unlock approachable explanations with a Plain-English Analogy, How It Actually Works, Game Rule, and Did You Know? fact.
- **Challenge Modes & Portable Saves:** Play Classic Campaign, Daily Fab Challenge (deterministic UTC date seed), Ironman Embargo, or Endless Sandbox, with shareable seed codes and JSON save export/import between desktop and Android.
- **Player-First Ethics:** Zero ads, zero energy timers, zero microtransactions, zero tracking SDKs, and 100% offline play.

---

## 3. Screenshot Shot-List (6 Key Frames)

1. **Hero 3D Megafab (Cinematic Angle):** Mid-game 5nm campus in Pacific Island Hub showing glowing EUV Lithography Bays, spinning Cryo-Chiller turbines, cyan UPW silos, and animated overhead FOUP wafer pods.
2. **Approachable Turn-1 Onboarding:** Advisor Coach Dr. Maya Lin highlighting the pulsing emerald Turn-1 Dust Zapper tile alongside plain-English building nicknames (*Laser Printer*, *Chip Spa*, *Mega Fan*, *Lego Stacker*).
3. **Murphy–Poisson Physics & Telemetry HUD:** Expanded right telemetry sidebar showing Yield % / Cash / Tension sparklines, live defect-density breakdown, and tile upgrade inspector.
4. **3-Branch R&D & Geopolitical Tech Tree:** Full modal showing unlocked 14nm/7nm/5nm nodes, Carbon Nanotube Pellicles, and Multilateral Silicon Accord with `?` Fabipedia links.
5. **High-Stakes Crisis Event Card:** Category-5 Typhoon or Rare-Earth Embargo modal showing immediate vs. delayed trade-offs and diplomatic tension bar.
6. **Collectible Fabipedia Encyclopedia Drawer:** Open drawer showing progress badge (`18 / 28`), plain-English analogy, real semiconductor physics, and Did You Know? card.

---

## 4. Zero-Tracking Data Safety & Privacy Declaration

- **Data Collected:** None.
- **Data Shared With Third Parties:** None.
- **Network Requests Required to Play:** Zero (100% offline single-bundle execution; zero external CDN fonts, scripts, images, or analytics calls).
- **Local Storage Usage:** Strictly on-device `localStorage` for auto-saving campaign state, persistent Fabipedia discoveries, achievements, local Daily Challenge scores, and audio/accessibility preferences. Users can export or clear their save at any time.

---

## 5. Platform Packaging & Native Architecture Notes

- **Steam / Steam Deck (Tauri v2):** Configured in `src-tauri/tauri.conf.json` at `1280×800` native Steam Deck resolution with strict offline CSP. Pure `src/sim/` core runs identically on Windows, macOS, and Linux.
- **Android (Capacitor):** Configured in `capacitor.config.ts` with safe-area insets (`env(safe-area-inset-*)`), >=44px touch targets, and portable JSON save transfer between phone and desktop.
- **Unreal Engine 5 / Native C++ Porting Path:** Because `src/sim/` is 100% pure deterministic TypeScript with zero UI/DOM imports and a Mulberry32 seeded PRNG + FNV-1a state hash (`computeStateHash`), the simulation layer can either drive an Unreal Engine 5 WebUI / Pixel Streaming front end directly or be ported 1:1 to UE5 C++ `UObject` structs verified against the exact same 10,080-seed golden state hashes.

---

## 6. Release Candidate Verification Checklist

- [x] `tsc --noEmit` strict TypeScript compilation clean (0 errors)
- [x] `vitest run` unit tests + 10,080-game Monte Carlo balance soak green
- [x] Production `dist/` bundle verified 100% offline (zero external HTTP/CDN URLs)
- [x] Procedural Web Audio engine (zero audio assets) with persistent mute preference
- [x] Colorblind-safe distinct conduit geometry/dash patterns & `prefers-reduced-motion` support
- [x] Desktop (1440×900 / 1280×800) & Mobile (360×780) layout verified with zero horizontal overflow
- [ ] Replace `com.waferstate.game` / `com.waferstate.desktop` signing IDs & supply final store icon assets prior to Play Console / Steamworks upload
