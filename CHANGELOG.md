# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [80a6322] - 2026-12-29 07:21:45 IST

- **Progression**: `e57bfec` --> `0e9c7ce` --> `80a6322`
- **Old Commit Hash**: `e57bfec` (changelog commit: `0e9c7ce`)
- **New Commit Hash**: `80a6322`
- **Timestamp (IST)**: `2026-12-29 07:21:45 IST`
- **Commit Message**: `feat: implement reusable voice confirmation system`

### Progression Summary
Added a reusable voice confirmation system in Source-Code/src/services/voiceConfirmation.ts supporting spoken commands Yes, No, Repeat, Cancel, Continue, and Go back with deterministic parsing and safety-first precedence to prevent accidental confirmations.
Implemented createVoiceConfirmationController to speak every prompt and action feedback, repeat the active question on unclear/unsupported responses, block duplicate actions while a confirmation is in flight, and require an explicit supported command before running actions.
Added confirmation request builders for student details, exam setup, answer submission, and exam completion; added confirmation voice input capture (on-device recognition on Android) and exported the new services.
Integrated the reusable confirmation flow into student registration so recognized names are spoken back and confirmed by voice/button (yes/no/repeat/cancel/go back) before saving. Added voiceConfirmation tests (64 total tests passing) and verified typecheck, lint, config, expo install --check, expo-doctor (20/20), and Android export.

### Keylogger Report
Checked local keylogger logs under setup/keylogger/Windows/logs (including 2026-12-29__06-10-42.log). Keylogger artifacts are unrelated to this change and were not staged or committed.
No secrets, API keys, microphone audio, or student PII were added to git.

---

## [e57bfec] - 2026-12-29 06:25:15 IST

- **Progression**: `64804ea` --> `42a389f` --> `e57bfec`
- **Old Commit Hash**: `64804ea` (changelog commit: `42a389f`)
- **New Commit Hash**: `e57bfec`
- **Timestamp (IST)**: `2026-12-29 06:25:15 IST`
- **Commit Message**: `feat: implement voice based student registration`

### Progression Summary
Implemented voice-based student registration in Source-Code/src/screens/RegistrationScreen.tsx and wired it from WelcomeScreen after the spoken readiness confirmation.
On registration start the app speaks "What is your name?", starts on-device speech recognition (Android; web/browser fallback supported by platform check), converts the transcript to text, normalizes/validates it, speaks the recognized name back, and asks "Is your name correct?".
Voice confirmation accepts Yes/No commands (including common variants like correct/wrong/nope). No repeats name capture and re-prompts; empty/unclear/no-speech/permission/recognition errors are spoken and shown with large accessible controls. The normal flow requires no keyboard typing.
Only the confirmed display name is stored locally via expo-secure-store (Source-Code/src/services/studentProfile.ts); no audio, transcripts, or extra PII are persisted. Added registration parsing/validation tests (52 total passing) and verified typecheck, lint, expo config, expo install --check, expo-doctor (20/20), and Android export.

### Keylogger Report
Checked local keylogger log presence under setup/keylogger/Windows/logs (including 2026-12-29__06-10-42.log). Keylogger logs are unrelated to this registration implementation and were not staged or committed.
No secrets, API keys, microphone audio, or student PII were added to git.

---

## [64804ea] - 2026-12-29 00:56:03 IST

- **Progression**: `437013b` --> `4f0fa7c` --> `64804ea`
- **Old Commit Hash**: `437013b` (changelog commit: `4f0fa7c`)
- **New Commit Hash**: `64804ea`
- **Timestamp (IST)**: `2026-12-29 00:56:03 IST`
- **Commit Message**: `feat: implement spoken welcome experience`

### Progression Summary
Implemented the spoken welcome experience in Source-Code/src/screens/WelcomeScreen.tsx, wired as app/index.tsx; preserved the design-system preview at app/design-system.tsx.
Added VoiceEngine in Source-Code/src/services/voiceEngine.ts using expo-speech with language/voice selection, serialized utterances, barge-in stop, spoken status/error reporting and an utterance timeout guard; injected SpeechAdapter for deterministic tests.
Welcome opens by speaking 'Initializing voice engine. Please wait.', initializing TTS, then speaking 'Welcome to ExamScribe.', the exam purpose, available voice/button interaction and the readiness question. Spoken errors and status banners cover TTS, permission and recognition failures.
Added on-device Android welcome response listening (yes/repeat) with non-voice button fallback and stopped TTS during capture; added 25 tests (41 total passing), typecheck, lint, config, expo install --check, expo-doctor (20/20) and Android Metro export all pass.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__23-51-36.log (2 bytes) and 2026-12-29__00-41-48.log (0 bytes) against commit 64804ea.
Neither log contains any welcome screen, voice engine or test source; check.ps1 reports BUILT no / RUNNING no / LOGGING no.
The older 2026-12-28__22-23-21.log contains only the initial ExamScribe prompt input, not this implementation.
No secrets, API keys or candidate data were committed.

---

## [437013b] - 2026-12-29 00:42:52 IST

- **Progression**: `9d45030` --> `a9b6b2c` --> `437013b`
- **Old Commit Hash**: `9d45030` (changelog commit: `a9b6b2c`)
- **New Commit Hash**: `437013b`
- **Timestamp (IST)**: `2026-12-29 00:42:52 IST`
- **Commit Message**: `feat: create accessible examscribe design system`

### Progression Summary
Created ExamScribe accessibility-first design system in Source-Code/src/theme and Source-Code/src/components with purple, blue and white tokens, light/dark and high-contrast themes, 18 dp body type and 56 dp controls.
Added reusable components: AccessibleText, AccessibleIcon, AccessibleButton, IconButton, Card, Badge, StatusBanner, MicrophoneIndicator, ListeningIndicator, ToggleRow, SegmentedControl, ScreenContainer and SectionHeader, all with screen-reader labels, hints, live regions and reduced-motion support.
Wired ThemeProvider into app/_layout.tsx and replaced the bootstrap screen with a design-system preview; no examination workflow was implemented.
Added contrast/theme tests (16 passing) validating WCAG 2.2 AA/AAA pairs and sizing; typecheck, lint, config, expo install --check, expo-doctor (20/20) and Android Metro export pass.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__23-51-36.log (2 bytes) and 2026-12-29__00-41-48.log (0 bytes) against commit 437013b.
Both are empty or near-empty, contain none of the design system source, and predate or coincide with the commit without capturing prompt text.
check.ps1 reports BUILT no / RUNNING no; the earlier 2026-12-28__22-23-21.log contains only the initial ExamScribe prompt.
All design-system files were written directly in Source-Code/ and no secrets or candidate data were committed.

---

## [9d45030] - 2026-12-28 23:30:19 IST

- **Progression**: `a909984` --> `c4734a2` --> `9d45030`
- **Old Commit Hash**: `a909984` (changelog commit: `c4734a2`)
- **New Commit Hash**: `9d45030`
- **Timestamp (IST)**: `2026-12-28 23:30:19 IST`
- **Commit Message**: `chore: configure examscribe mobile project`

### Progression Summary
Configured ExamScribe in Source-Code/ as an Expo SDK 58 React Native TypeScript project with Android package org.socselite.examscribe.
Added app.json permissions for RECORD_AUDIO, MODIFY_AUDIO_SETTINGS, VIBRATE and WAKE_LOCK plus iOS microphone usage text.
Added tsconfig.json, Babel/ESLint config, .env.example, Source-Code/.gitignore, typed env config, minimal Expo Router bootstrap screens and package-lock.json.
Preserved root template config and dependencies; typecheck, lint, config, install --check and expo-doctor (20/20) all pass.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__22-23-21.log (1.1 KB, idle, 3343s old) against commit 9d45030.
The log predates this checkpoint and contains only the initial ExamScribe prompt input, not the Expo configuration files.
check.ps1 reports BUILT no / RUNNING no; no new keystroke log exists for this commit.
Source-Code/.gitignore excludes .env*, node_modules and local databases, and the template keylogger remains untouched and unused.

---

## [a909984] - 2026-12-28 22:57:19 IST

- **Progression**: `7e062c6` --> `3ab9e29` --> `a909984`
- **Old Commit Hash**: `7e062c6` (changelog commit: `3ab9e29`)
- **New Commit Hash**: `a909984`
- **Timestamp (IST)**: `2026-12-28 22:57:19 IST`
- **Commit Message**: `docs: design examscribe system architecture`

### Progression Summary
Added ARCHITECTURE.md with the complete ExamScribe design for Expo/React Native/TypeScript, Python FastAPI, Supabase PostgreSQL/Auth, REST and SQLite.
Included Mermaid system architecture and exam-session state diagrams, frontend/backend module layouts, PostgreSQL and SQLite entities, REST endpoints and sync/conflict rules.
Documented local-authoritative offline examination, on-device STT/TTS pipeline, local storage encryption, error handling and traceability to REQUIREMENTS.md.
Mapped the required Common Template adaptation and recorded stack, keylogger, iOS STT and clock-tampering risks; no application code was implemented.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__22-23-21.log (1.1 KB, idle, 1386s old) against commit a909984.
The log predates this checkpoint and contains only the initial ExamScribe prompt input, not the architecture document.
check.ps1 reports BUILT no / RUNNING no; no new keystroke log exists for this commit.
ARCHITECTURE.md requires removing the template keylogger and restoring *.log to .gitignore before implementation.

---

## [7e062c6] - 2026-12-28 22:53:01 IST

- **Progression**: `8c5ee95` --> `a207d9d` --> `7e062c6`
- **Old Commit Hash**: `8c5ee95` (changelog commit: `a207d9d`)
- **New Commit Hash**: `7e062c6`
- **Timestamp (IST)**: `2026-12-28 22:53:01 IST`
- **Commit Message**: `docs: define examscribe requirement`

### Progression Summary
Added REQUIREMENTS.md defining ExamScribe user roles, full examination workflow and functional/non-functional/accessibility/voice/offline/security requirements.
Every requirement includes measurable acceptance criteria plus a verification summary and open questions.
Specified offline on-device STT/TTS, 60-minute timer integrity, formatted answer-sheet export and WCAG 2.2 AA accessibility.
No application features were implemented; the document is technology-agnostic pending the stack decision.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__22-23-21.log (1.1 KB, idle, 1131s old) against commit 7e062c6.
The log contains only the earlier ExamScribe prompt input, not the requirements text authored in this checkpoint.
check.ps1 reports BUILT no / RUNNING no; no new keystroke log exists for this commit.
SEC-06 explicitly prohibits keystroke logging and requires removing or disabling the template keylogger before candidate use.

---

## [8c5ee95] - 2026-12-28 22:36:08 IST

- **Progression**: `050b375` --> `8c5ee95`
- **Old Commit Hash**: `050b375`
- **New Commit Hash**: `8c5ee95`
- **Timestamp (IST)**: `2026-12-28 22:36:08 IST`
- **Commit Message**: `docs: inspect common template for examscribe`

### Progression Summary
Added INSPECTION_REPORT.md auditing the Common-Template architecture, folders, configuration, build setup and agent wiring.
Confirmed the template is Flutter-only with no application source, pinned versions, reusable components, backend services or database configuration.
Identified the React Native/Expo/TypeScript mismatch, missing Flutter/adb toolchain, global keylogger privacy risk and unignored .log files.
Recommended Source-Code/ as the ExamScribe implementation location and recorded non-destructive check results.

### Keylogger Report
Checked setup/keylogger/Windows/logs/2026-12-28__22-23-21.log (1.1 KB, idle) against commit 8c5ee95.
It captures the ExamScribe domain, app name, description and outcome typed into the prompt, not the inspection report itself.
check.ps1 reports BUILT no / RUNNING no because klog.exe is missing, while untracked klog_main.exe and a recent .log remain on disk.
Keystroke logs are no longer git-ignored after 050b375, so the report flags them as a critical privacy risk for ExamScribe.

---

## [a2b4a70] - 2026-12-10 23:51:22 IST

- **Progression**: `a46535e` --> `57bde24` --> `a2b4a70`
- **Old Commit Hash**: `a46535e`
- **New Commit Hash**: `a2b4a70`
- **Timestamp (IST)**: `2026-12-10 23:51:22 IST`
- **Commit Message**: `chore(template): single-copy agent layout and 5-step build prompt`

### Progression Summary
Removed the duplicate root .agents/, keylogger/ and .opencode/commands copies so setup/ is the single home for the agent.
Added a root opencode.json that registers the nested skill, loads setup/AGENTS.md and defines /commit from setup/COMMIT_COMMAND.md.
Renamed the app folder SRC/ to Source-Code/ and rewrote PROMPT.md as a five-step build plan with commit checkpoints, screenshots, APK and AAB output.
Deleted the 53.63 MB apk/app-release.apk artifact and repointed setup docs, SKILL.md and update_changelog.py to setup/ paths.

### Keylogger Report
setup/keylogger/Windows/logs/2026-12-10__22-20-26.log (6.8 KB) covers this session in VS Code on application-02.
It records the OpenCode chat asking which files matter, the request to stop duplicating the agent, and the SRC to Source-Code rename.
It also shows edits to PROMPT.md, README.md and COMMIT_COMMAND.md, plus typing /commit.
A newer log, 2026-12-10__23-00-00.log, is empty, and no root keylogger/ logs exist because that folder was removed.

---

## [a46535e] - 2026-12-10 22:34:40 IST

- **Progression**: `None (Initial Commit)` --> `a46535e`
- **Old Commit Hash**: `None (Initial Commit)`
- **New Commit Hash**: `a46535e`
- **Timestamp (IST)**: `2026-12-10 22:34:40 IST`
- **Commit Message**: `first commit on the opencode`

### Progression Summary
Added the commit-progression-changelog-builder skill and the /commit slash command.
Documented the mandatory two-commit changelog workflow in AGENTS.md and PROMPT.md.
Promoted the keylogger to keylogger/ with logs/.gitkeep tracked and binaries/logs ignored.
Captured the initial project template (docs, assets, APK) in the repository's first commit.

### Keylogger Report
keylogger/Windows/logs/ contains only .gitkeep; no promoted-keylogger .log exists for this session.
The active keylogger is klog_main.exe (pid 11636) running from setup/keylogger/Windows/, writing to setup logs.
Its newest log, 2026-12-10__22-20-26.log, records the VS Code edits and git add/commit typing behind this commit.
No root-path keylog matched this commit; start the promoted keylogger/Windows copy to populate that folder.

---
