# Wafer State — Year-1 Post-Launch Content Roadmap & Expansion Architecture

*Wafer State* is engineered around a pure, deterministic, data-driven simulation kernel (`src/sim/`) and a sandboxed Expansion & Mod Pack registry (`src/sim/expansions.ts` + `src/sim/mods.ts`). This lets the studio and community ship rich new narrative acts, process eras, founding corridors, hardware classes, and Fabipedia science cards **without breaking deterministic seeds, binary CRC32 replays, or existing player saves**.

---

## Ethical Content Philosophy (Zero Dark Patterns)
- **Zero ads, zero energy timers, zero microtransactions, zero lootboxes.**
- **Free Quarterly Content Updates** expand core balance, quality-of-life, Daily Challenges, and Fabipedia science cards for all players.
- **Full Feature Expansions** add major new technological eras, multi-act narrative arcs, regions, and systems while keeping base-game balance intact.

---

## Year-1 Content Roadmap

### Expansion 1: *Frontier Horizons* (`v1.1.0` — **SHIPPED & PLAYABLE NOW**)
*Pushes past 1.4nm silicon into the four great post-Moore frontiers.*
- **2 New Story Acts (Acts IV & V):**
  - *Act IV: The Angstrom & Photonics Shift* (16 Qtrs, Alpine Quantum Valley) — Overcome the copper interconnect wall with `1.0nm` Silicon Photonics & Autonomous Robotics fleets.
  - *Act V: Cislunar Quantum Horizon* (18 Qtrs, Lunar Helium Ridge) — Master `0.7nm` Cryo-Quantum Hybrid cores and lunar vacuum foundry logistics.
- **Branching Narrative Story Beats (`src/sim/storyBeats.ts`):** Character-driven executive transmissions across Acts I–V with persistent decision flags and mid-act twists.
- **2 New Founding Corridors:** *Alpine Quantum Valley* (sub-zero glacial cryo-cooling + R&D elite) and *Lunar Helium Ridge* (hard-vacuum ultra-low defects + harsh water reclamation).
- **2 Post-1.4nm Process Nodes:** `1.0nm` Photonic Angstrom & `0.7nm` Cryo-Quantum Hybrid.
- **5th Tech Branch (*Frontier Horizons* — 8 Nodes):** Silicon Photonics Waveguides, Co-Packaged Optical Switches, Neuromorphic Spiking Arrays, Autonomous Cleanroom Robotics, Dilution Cryo-Fridge Loops, Quantum-Classical Hybrid Qubits, Lunar Regolith Refining, and Cislunar Vacuum Megafabs.
- **4 Frontier Hardware Classes:** Photonic Optical Switch, Cryo-Quantum Hybrid Core, Neuromorphic Robotics Edge Brain, and Cislunar Vacuum Compute Tile.
- **4 New Challenge Scenarios** (*The Copper Wall*, *Milli-Kelvin Race*, *Autonomous Fleet Boom*, *First Lunar Cleanroom*) — bringing total handcrafted campaigns to **14** (5 Story Acts + 9 Challenge Scenarios).
- **Expanded World Cast:** +4 Frontier Mega-Corps (`15` total), +4 Executives/Characters (`24` total), +2 Frontier Principal Scientists (`10` total), +6 Frontier Crisis Events (`20` total), and **+20 Fabipedia Science Cards** (`72 → 92`).

---

### Free Update 1.2: *Foundry Federation & Rival Diplomacy* (Quarter +1)
- **Multi-Campus Sister Fabs:** Link a secondary packaging or wafer annex in a second region to hedge quakes, droughts, and tariffs.
- **Dynamic Supply Treaties & Tooling Joint Ventures:** Co-fund next-gen High-NA & optical lithography equipment lines directly with *Vanguard Litho* or *Lumen Photonics*.
- **In-Game Scenario & Story Studio:** Visual JSON creator UI with live schema validation, one-click test play, and portable `.wfpk.json` export.
- **+8 Fabipedia Cards** (92 → 100 Milestone: *The Century of Silicon*).

---

### Expansion 2: *Sovereign Supply & Deep-Sea Arteries* (Quarter +2)
- **Act VI: Subsea Cables & Energy Sovereignty:** Undersea fiber corridors, small modular nuclear micro-reactors (SMRs), sovereign wealth fund buyouts, and multilateral export tribunals.
- **2 New Corridors:** *Equatorial Orbital Spaceport* & *Geothermal Volcanic Rift*.
- **Lithography Toolmaker Track:** Build and license your own EUV/Photonic stepper optics to rival foundries—or restrict exports as strategic leverage.
- **Custom Foundry-for-Hire Contracts:** Fulfill bespoke multi-quarter wafer allocations for AI startups, automotive fleets, and defense ministries with strict SLA yield penalties.

---

### Expansion 3: *Bio-Silicon & Endless Prestige Eras* (Quarter +3)
- **Act VII: The Living Wafer:** Neuromorphic swarm economies, bio-compatible sensor silicon, room-temperature superconducting buses, and DNA archival cold-storage wafers.
- **Endless Prestige System (*Silicon Centuries*):** Complete a 40-quarter era to spin off a *Foundry Legacy Charter* carrying specialized engineering doctrines, persistent scientist alumni, and escalating global competition into Era II & III.
- **Full Community Localization Pack:** Complete community-reviewed translations for `ES`, `JA`, `ZH`, `DE`, `FR`, and `KO` powered by the verified `src/i18n/` key registry.

---

### Flagship Desktop Horizon: Unreal Engine 5 Visual Edition (Year 2)
- Driven by the **exact same deterministic `src/sim/` engine** via our documented JSON/WFS1 tick boundary ([UE5_PORT_ARCHITECTURE.md](file:///c:/Users/scott/Wafer-State/docs/UE5_PORT_ARCHITECTURE.md)), bringing Nanite interior cleanroom walkthroughs, Lumen volumetric EUV lithography bays, and orbital constellation views while preserving 100% cross-save parity with Web, Steam Deck, and Android.

---

## Modular Expansion Pack Architecture (`src/sim/expansions.ts`)

Every expansion declares an immutable, versioned `ExpansionPack` manifest:
- `id`, `version`, `title`, `subtitle`, `eraBadge`, `enabledByDefault`
- Content manifest lists: `regionIds`, `actIds`, `scenarioIds`, `techIds`, `computeClassIds`, `fabipediaIds`
- **Zero Core Regression Guarantee:** Toggling expansions on or off never breaks core campaign balance (`CORE_REGION_LIST` 10,080-game soak), `WFS1` CRC32 binary replays, or `v1→v6` save migration.
