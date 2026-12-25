# Steam & Steam Deck Release Checklist — Wafer State v1.0.0-rc1

## 1. Desktop Build (Tauri)
- [ ] Verify `npm run verify:release` passes (0 TS errors, 100% Vitest pass, 0 Vite warnings, gzip budget pass).
- [ ] Verify Rust toolchain (`rustc --version`, `cargo --version`) and Tauri CLI (`npx tauri --version`) are installed on the release build machine.
- [ ] Confirm `src-tauri/tauri.conf.json` version matches `1.0.0-rc1` (or `1.0.0` at GA), bundle identifier is finalized, and icons (`src-tauri/icons/`) are populated from `public/icon.svg`.
- [ ] Build Windows NSIS/MSI and Linux AppImage/tarball via `npm run tauri:build`.
- [ ] Smoke-test offline launch (disconnect network, launch desktop binary, confirm zero console errors, audio playback, save persistence, and clean exit).

## 2. Steam Deck Verified Checklist (1280×800)
- **Display & Readability:** Default `1280×800` 16:10 viewport verified with crisp typography; players can scale HUD text from `90%` to `125%` in Settings.
- **Default Graphics Preset:** Balanced or Low preset locks 60 FPS with minimal battery drain; High preset enables selective Unreal Bloom.
- **Gamepad / Controller Mapping (`useGamepadControls.ts`):**
  - Left Stick / D-Pad: Pan 3D cleanroom campus
  - Right Stick: Orbit camera yaw & zoom
  - `LB` / `RB`: Cycle cleanroom building tool
  - `A`: Advance Quarter
  - `B`: Close active modal / drawer
  - `X`: Toggle Grand Strategy Empire drawer
  - `Y`: Toggle Research Tech Tree
  - `Start`: Open Save / Settings menu
  - Right Trackpad (Steam Input): Fine tile pointer click & hover tooltips
- **Offline Play:** 100% playable on flights/commutes with zero DRM check-ins or external API calls.

## 3. Steam Cloud Auto-Save Path
Configure Steamworks Auto-Cloud to mirror the Tauri WebView app-data directory containing `localStorage` + exported `.json` saves:
- **Windows:** `%APPDATA%\com.waferstate.app\`
- **Linux / Steam Deck:** `~/.local/share/com.waferstate.app/`
- **macOS:** `~/Library/Application Support/com.waferstate.app/`
- Cross-platform manual portability is additionally supported via Settings → **JSON File** or **WFS1 Binary CRC32** export/import.

## 4. Steamworks Achievements Mapping (14 Persistent Milestones)

| Internal ID | Steam Display Name | Unlock Condition |
| :--- | :--- | :--- |
| `first_clean_batch` | First Clean Batch | Reach ≥80% wafer yield on any process node |
| `yield_perfectionist` | Six-Sigma Virtuoso | Hit ≥90% wafer yield on a live campus |
| `sub_2nm_pioneer` | Sub-2nm Pioneer | Unlock and ramp the 2nm Gate-All-Around node |
| `angstrom_visionary` | Angstrom Visionary | Unlock 1.4nm High-NA EUV lithography |
| `scholar_fabipedia` | Master of the Fabipedia | Discover all 72 Fabipedia science cards |
| `quake_survivor` | Seismic Resilience | Survive a 6.4-magnitude earthquake event |
| `zero_borrowing_run` | Debt-Free Sovereign | Win without negative cash or Emergency Bridge Loan |
| `diplomatic_shield` | Treaty Architect | Keep Geopolitical Tension ≤25 while winning |
| `market_hegemon` | Silicon Hegemon | Capture ≥45% global market share |
| `speed_silicon` | Rapid Tape-Out | Achieve Campaign Victory by Quarter 24 |
| `ironman_victor` | Embargo Defier | Win the Ironman Embargo Challenge scenario |
| `green_megafab` | Zero-Waste Cleanroom | Unlock Closed-Loop UPW Reclaim & Clean Microgrid |
| `master_architect` | Megafab Architect | Upgrade a cleanroom structure to Level 3 |
| `daily_contender` | Daily Fab Contender | Complete a seeded UTC Daily Fab Challenge |

## 5. Content & Store Disclosures
- **AI/Procedural Note:** Zero external generative API calls at runtime; all 3D geometry, Web Audio SFX, and deterministic rival AI run locally on-device.
- **Age Rating:** Suitable for General Audiences (ESRB E / PEGI 3 — abstract economic/geopolitical strategy, zero graphic violence, zero gambling/lootboxes, zero microtransactions).
- **Privacy:** Declare zero telemetry and zero third-party data collection (link `PRIVACY_POLICY.md`).
