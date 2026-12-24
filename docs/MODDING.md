# Wafer State — Safe JSON Modding & Custom Scenario Guide

*Wafer State* includes a sandboxed JSON Mod & Custom Scenario Loader (`src/sim/mods.ts`) that lets creators share custom scenarios, rival corporation doctrines, and extra Fabipedia entries with zero JavaScript execution and zero external network fetches.

## Security & Sandbox Rules
- Pure JSON only (`packVersion: 1`, max size `200 KB`).
- Strictly blocks `http://`, `https://`, `<script>`, `javascript:`, `eval(`, and `Function(`.
- Enforces safe numeric bounds (`startingCashM`: `80..2000`, `startingTension`: `0..85`, `quartersLimit`: `8..60`).

## Example Pack
See [docs/examples/example_scenario.json](examples/example_scenario.json) — or launch it directly inside the game via **Campaign Setup → JSON Mod Loader → Load Built-In “Arctic AI Supercycle” Mod**.

## Supported Fields
- `scenario`: `{ regionId, difficulty, seedCode, startingCashM, startingTension, startingNode, quartersLimit }`
- `rivalDoctrines`: Map any corp ID (`formosa_foundry`, `kestrel_silicon`, `hana_semi`, `byteforge_fab`, `vanguard_litho`, `nordic_minerals`, `novacore_labs`, `aethermind`, `stratacloud`, `ironcrest_defense`, `aegis_orbital`) to `'Leading-Edge Pursuer' | 'Cost Leader' | 'Vertical Monopolist' | 'Patent Litigant' | 'Defense Hawk' | 'Aggressive Acquirer'`.
- `customFabipedia`: Up to 16 plain-English encyclopedia entries (`id, title, nickname, analogy, howItWorks, gameRule, didYouKnow`).
