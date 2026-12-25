# Wafer State — Privacy Policy (Offline-First, Zero Tracking)

**Effective Date:** Release Candidate `v1.0.0-rc1`  
**Applies To:** Wafer State Web/PWA Demo, Steam (Desktop / Steam Deck), and Android (Google Play)

## 1. Plain-English Summary

**Wafer State collects zero personal data.** There are no user accounts, no behavioral analytics, no ad SDKs, no crash-dump phone-home servers, and no external network requests during gameplay.

## 2. Information We Collect

**None.** Wafer State does not collect, transmit, store remotely, or sell:
- Personal identifiers (name, email, phone, device ID, advertising ID)
- Gameplay telemetry, analytics, or session metrics
- Location, contacts, camera, microphone, or background sensor data
- Financial or payment information (storefront purchases are handled exclusively by Steam or Google Play under their own policies)

## 3. On-Device Local Storage Only

To preserve your progress offline, Wafer State stores the following data strictly on your own device (`localStorage` on Web/Tauri/Capacitor):
- Current campaign auto-save (`wafer_state_save_v5`) and rolling pre-crisis/yearly backup (`wafer_state_backup_v5`)
- Persistent Fabipedia discoveries, milestones, accessibility preferences, and local Daily Challenge scores (`wafer_state_profile_v5`)

You have full ownership of this data and may export it as portable JSON or verified `WFS1` Binary CRC32 replay strings, restore backups, or clear it permanently via the Settings modal or your OS/browser storage controls.

## 4. Platform-Specific Notes

- **Web / PWA:** Uses a same-origin offline Service Worker (`sw.js`) solely to cache bundled application files for offline play. Zero external fonts, CDNs, or third-party scripts are requested.
- **Steam (Tauri):** Optional Steam Cloud sync, if enabled by the user in Steam settings, syncs only the local save files via Valve's Steam Cloud infrastructure.
- **Android (Capacitor):** Requests zero sensitive permissions (`INTERNET` is not required for gameplay). Optional tactile vibration uses only local OS haptics.

## 5. Children's Privacy

Because Wafer State collects no personal information from any user of any age, it is safe for classrooms, students, and families learning semiconductor physics via Fabipedia.
