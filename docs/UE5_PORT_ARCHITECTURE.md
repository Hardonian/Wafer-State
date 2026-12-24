# Wafer State — Unreal Engine 5 Portability Architecture

## 1. Architectural Principle: Deterministic Core, Interchangeable 3D Renderer

*Wafer State* separates **100% of game rules, physics, AI corporations, espionage, M&A, supply chain, and PRNG state** inside `src/sim/` with zero React, DOM, WebGL, or browser dependencies.

This clean boundary allows the exact same deterministic simulation core to drive:
1. **Current Web / Steam (Tauri) / Android (Capacitor) Flagship:** Three.js WebGL2 PBR + ACES Filmic + `UnrealBloomPass` renderer (`src/render3d/`).
2. **Future Unreal Engine 5 Desktop Flagship:** Native UE5.4+ Lumen/Nanite/Niagara client consuming `src/sim/` via either:
   - **Option A (Fastest):** Embedded V8 / QuickJS / WASM host running the compiled `src/sim/` bundle inside a UE5 `UGameInstanceSubsystem` (`UWaferSimSubsystem`), exchanging JSON state snapshots over a synchronous in-process bridge.
   - **Option B (Pure C++ Port):** 1:1 translation of `src/sim/*.ts` structs into `USTRUCT(BlueprintType)` C++ validated against the exact same **FNV-1a state hash** (`computeStateHash`) across 10,080 seeded Monte Carlo campaigns.

---

## 2. Deterministic Tick & Command Boundary

UE5 runs real-time visuals at `60–120 FPS` (`Tick(float DeltaTime)`), whereas *Wafer State* advances discrete simulation quarters **only on explicit player commands**:

```
UE5 Player Input (Enhanced Input / UMG)
   │
   ▼  Dispatch Command JSON: { type, payload }
┌────────────────────────────────────────────────────────┐
│  Deterministic Simulation Core (src/sim/ or C++ port)  │
│  • Seeded Mulberry32 PRNG (rngState uint32)            │
│  • Pure state transition: (State, Command) -> State'   │
│  • FNV-1a verification hash: computeStateHash(State')  │
└────────────────────────────────────────────────────────┘
   │
   ▼  Emit Immutable Snapshot JSON (schemaVersion = 3)
UE5 Scene Reconciler (AFabCampusActor + UMG / CommonUI)
   • Diffs 8x6 grid buildings -> spawns/upgrades Nanite StaticMeshes
   • Updates spline conduits & Niagara VFX (steam, sparks, rain, FOUPs)
   • Spawns 3D-projected floating cues (WidgetComponent)
```

### Supported Command Envelope
```json
{
  "command": "PLACE_BUILDING | UPGRADE_BUILDING | DEMOLISH_BUILDING | RESEARCH_TECH | ADVANCE_QUARTER | RESOLVE_EVENT | ACCEPT_DEAL | BUY_STAKE | LAUNCH_TAKEOVER | EXECUTE_COVERT_OP | EXECUTE_BACKROOM | UPGRADE_DEFENSE | LAUNCH_ORBITAL | LAUNCH_SKU | MANAGE_MATERIAL | SET_TRANSIT_LANE",
  "payload": { "x": 4, "y": 2, "type": "cleanroom_hepa" }
}
```

### State Snapshot Wire Contract (`SaveEnvelope` v3)
- `schemaVersion: 3`
- `state.seed`, `state.rngState`: exact 32-bit PRNG state for bit-identical replay
- `state.grid[6][8]`: tile `padBonus`, `building { id, type, level, health, adjacencyBonus }`
- `state.resources` & `state.yieldBreakdown`: real-time Murphy–Poisson telemetry for UMG gauges & sparklines
- `state.activeWeather`: `'clear' | 'typhoon' | 'quake' | 'brownout'` driving UE5 weather/post-process blend weights
- `state.unlockedTechs`: `'space_leo_sat'` toggles UE5 Space Era SkyAtmosphere + Starfield material
- `state.visualCues[]`: `{ id, x, y, text, tone, quarter }` one-shot floating popups anchored at world tile coordinates
- `state.corps[]`, `state.characters[]`, `state.scientists[]`, `state.skus[]`, `state.supplyChain[]`, `state.logistics`

---

## 3. Camera, Coordinate & Shader Parity Mapping

| Three.js WebGL2 (`src/render3d/`) | Unreal Engine 5 Equivalent |
| --- | --- |
| `TILE_SIZE = 2.15`, `TILE_PITCH = 2.31` (meters) | `231.0 cm` UE grid pitch (`1 m = 100 uu`) |
| `gridToWorld(x, y)` centered on `(0,0,0)` | `FVector((x - 3.5f) * 231.f, (y - 2.5f) * 231.f, 0.f)` (Z-up) |
| Spherical orbit camera (`Iso`, `Cine`, `Top`) | `APawn` + `USpringArmComponent` (`TargetArmLength` 1100–3400 cm) + smooth `FMath::FInterpTo` |
| `ACESFilmicToneMapping` + `UnrealBloomPass` | Native UE5 Filmic Tonemapper + `APostProcessVolume` Bloom (`Intensity 0.35`, `Threshold 1.0`) |
| `applyThermalOverlayToBuilding` | Post-Process Material Blendable (`CustomDepth` stencil per building health/thermal load) |
| `createConduitTubeMesh` + moving beads | `USplineMeshComponent` + Niagara ribbon/particle pulse along spline |
| Chiller steam, defect sparks, typhoon rain | Niagara GPU particle emitters bound to `activeWeather` & `building.health` |
| Earthquake damped shake | `UCameraShakeBase` (`PerlinNoiseCameraShakePattern`) triggered on `activeWeather == 'quake'` |
| Regional lighting themes (4 corridors) | 4 `UDataAsset` Lighting Scenarios (`DirectionalLight`, `SkyLight`, `ExponentialHeightFog`) |

---

## 4. Cross-Platform Save & Determinism Verification

Because `serializeSave()` emits pure JSON (`schemaVersion = 3`) and `computeStateHash()` hashes canonical simulation fields, a save file exported from **Web**, **Android (Capacitor)**, **Steam (Tauri)**, or a future **UE5 native build** loads seamlessly across every platform and can be automatically regression-tested against golden seed hashes in CI.
