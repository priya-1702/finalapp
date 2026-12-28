# Source-Code/ — ExamScribe

Expo / React Native / TypeScript application configured for ExamScribe. All `npm` and `expo` commands run from this folder.

- **Application name:** ExamScribe
- **Android package / iOS bundle ID:** `org.socselite.examscribe`
- **Expo SDK:** 58 (`react-native` 0.88.2, TypeScript ~6.0.3)
- **Offline-first:** SQLite + on-device STT/TTS; core examination does not require connectivity.

## Scripts

```powershell
npm install
npm start              # Expo dev server
npm run android        # Android device / emulator
npm run ios            # iOS simulator
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm test               # jest
npm run config         # expo config --type public
npm run doctor         # expo-doctor
npm run prebuild       # generate native android/ios folders
npm run build:android  # EAS Android build
npm run build:ios      # EAS iOS build
```

## Environment variables

Copy `.env.example` to `.env` for local development. Only `EXPO_PUBLIC_*` values are exposed to the client bundle; `.env` files are git-ignored. Never commit API keys, signing keys, service-role keys or candidate data. Supabase Auth URL and publishable key are injected by the institution's local/CI environment.

## Android permissions

Declared in `app.json`: `RECORD_AUDIO` (voice dictation), `MODIFY_AUDIO_SETTINGS` (audio routing/ducking), `VIBRATE` (accessible tactile cues), `WAKE_LOCK` (keep screen awake during a timed exam). iOS declares `NSMicrophoneUsageDescription`. Kiosk/lock-task mode requires device-owner provisioning rather than a runtime permission.
