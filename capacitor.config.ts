/**
 * Capacitor (Android / iOS) packaging scaffold for Wafer State.
 * Web dev and production builds do NOT require Android Studio or Capacitor CLI installed.
 *
 * To build Android locally once Android Studio + JDK are installed:
 *   npm i -D @capacitor/cli @capacitor/core @capacitor/android
 *   npm run build
 *   npx cap add android
 *   npx cap sync android
 *   npx cap open android
 */
const config = {
  appId: 'com.waferstate.game', // Replace with your Play Console package ID before release
  appName: 'Wafer State',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#060b14',
  },
};

export default config;
