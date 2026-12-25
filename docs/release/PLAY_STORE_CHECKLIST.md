# Google Play Store Release Checklist — Wafer State v1.0.0-rc1

## 1. Capacitor Android Build & AAB Signing Steps
- [ ] Run `npm run verify:release` so `dist/` is strictly clean and within mobile gzip budgets.
- [ ] Confirm Android Studio / JDK 17+ and Android SDK Platform 35 are installed on the release workstation.
- [ ] Verify `capacitor.config.ts` (`appId`, `appName: "Wafer State"`, `webDir: "dist"`). Replace placeholder package ID with your registered Play Console reverse-domain ID before first upload.
- [ ] Sync built web assets into Android project:
  ```bash
  npm run cap:sync
  ```
- [ ] Confirm `android/app/build.gradle` sets:
  - `compileSdkVersion = 35`
  - `targetSdkVersion = 35`
  - `minSdkVersion = 24` (WebGL2 + modern Chrome WebView support)
  - `versionCode` incremented monotonically (`1` for initial RC1 internal test track)
  - `versionName = "1.0.0-rc1"`
- [ ] Generate upload keystore (keep offline outside git!) and build signed Android App Bundle:
  ```bash
  cd android && ./gradlew bundleRelease
  ```
- [ ] Verify `.aab` output (`android/app/build/outputs/bundle/release/app-release.aab`) on a physical Android phone and mid-tier GPU device (test 3D Low/Balanced quality preset, WebGL context-loss fallback to 2D on background/resume, haptic taps, and safe-area notch padding).

## 2. Mobile QA Checklist
- [ ] Touch pinch-to-zoom, 1-finger drag/tap tile building, and 2-finger orbit tested at `390×844` and `412×915`.
- [ ] Comfortable `>=44px` tap targets on primary HUD & Build Dock controls; zero horizontal scrolling.
- [ ] Audio mute preference persists across app backgrounding/restart; Web Audio cleanly suspends when app backgrounds.
- [ ] Portable JSON & `WFS1` Binary CRC32 save export/import verified between Android and Steam/Web.

## 3. Google Play Data Safety Questionnaire Answers
- **Does your app collect or share any of the required user data types?** → **No**
- **Is all of the user data collected by your app encrypted in transit?** → *N/A (zero data collected or transmitted)*
- **Does your app contain ads?** → **No**
- **Does your app offer in-app purchases?** → **No** (premium single-purchase / free web demo; zero energy timers or pay-to-win)
- **Privacy Policy URL:** Host `docs/release/PRIVACY_POLICY.md` on your public studio page and paste the URL into Play Console → App Content → Privacy Policy.
- **App Permissions:** Zero sensitive runtime permissions required; only local vibration/haptics when enabled.
