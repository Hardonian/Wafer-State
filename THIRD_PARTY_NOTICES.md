# Third-Party Open-Source Software Notices

*Wafer State* (`v1.0.0-rc1`) is built using open-source software packages bundled at build time. No third-party runtime telemetry, analytics, advertising, or external CDN assets are loaded.

## Production Runtime Dependencies

| Package | Version | License | Purpose |
| :--- | :--- | :--- | :--- |
| `react` | `^19.1.0` | MIT | Declarative UI component runtime |
| `react-dom` | `^19.1.0` | MIT | Browser DOM rendering |
| `three` | `^0.188.0` | MIT | WebGL2 3D PBR megafab renderer & post-processing |
| `lucide-react` | `^0.511.0` | ISC | Clean vector iconography bundled offline |

## Development, Build & Packaging Tooling

| Package | Version | License | Purpose |
| :--- | :--- | :--- | :--- |
| `vite` | `^6.3.5` | MIT | Bundler and offline asset optimization |
| `@vitejs/plugin-react` | `^4.5.0` | MIT | React JSX/HMR integration |
| `tailwindcss` & `@tailwindcss/vite` | `^4.1.7` | MIT | Utility CSS token compilation |
| `typescript` | `^5.8.3` | Apache-2.0 | Static type safety |
| `vitest` | `^3.1.4` | MIT | Deterministic unit tests & Monte Carlo balance soak |
| `@types/react`, `@types/react-dom`, `@types/three` | latest | MIT | TypeScript declaration files |
| `playwright` *(dev QA)* | latest | Apache-2.0 | Automated desktop & mobile headless E2E verification |

## Optional Native Storefront Wrappers (Not Bundled in Web Runtime)

- **Tauri** (`MIT` / `Apache-2.0`): Desktop packaging for Steam & Steam Deck (`src-tauri/tauri.conf.json`).
- **Capacitor** (`MIT`): Android WebView wrapper & native haptics bridge (`capacitor.config.ts`).

## License Texts Summary

- **MIT License:** Permission is granted, free of charge, to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software subject to retaining the copyright and permission notice.
- **ISC License:** Permission to use, copy, modify, and/or distribute the software for any purpose with or without fee is granted provided the copyright notice and permission notice appear in all copies.
- **Apache License 2.0:** Licensed under the Apache License, Version 2.0; provided on an "AS IS" basis without warranties or conditions of any kind.

All *Wafer State* game design, simulation kernels, 3D procedural geometry, procedural Web Audio synthesis, characters, corporations, campaigns, and 72 Fabipedia entries are 100% original IP.
