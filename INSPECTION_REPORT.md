# ExamScribe — Common Template Inspection Report

- **Date:** 2026-12-28
- **Remote:** https://github.com/SOCS-Elite-WR-2027/Common-Template.git (`main`, HEAD `050b375`)
- **Local clone:** `C:\Users\WELCOME\Desktop\examscribe-app\Common-Template`
- **Scope:** Read-only audit; no unrelated files modified or deleted.

## 1. Architecture and folder layout

The repository is a **scaffolding-only template** (20 tracked files) with no application source code yet.

| Path | Contents / Role |
| --- | --- |
| `Source-Code/` | Only `README.md`. Intended home of the Flutter app; all `flutter` commands run here. |
| `setup/` | Single-copy agent tooling: `.agents/skills/commit-progression-changelog-builder/` (`SKILL.md`, `scripts/update_changelog.py`), `AGENTS.md`, `COMMIT_COMMAND.md`, `README.md`, and `keylogger/Windows/` (C++ source + PowerShell scripts). |
| `apk/` | `README.md` only; generated `.apk`/`.aab` copied here at release, not committed. |
| `assets/` | `README.md` and `screenshots/.gitkeep`; 5–6 development screenshots go here. |
| Root | `README.md` (one-line title), `PROMPT.md` (5-step build prompt), `CHANGELOG.md`, `opencode.json`, `.gitignore`. |

**Configuration (`opencode.json`):** registers `./setup/.agents/skills`, loads `setup/AGENTS.md`, and defines `/commit` from `setup/COMMIT_COMMAND.md`. Root `AGENTS.md` mandates a two-commit checkpoint (feature commit + `docs(changelog): record progression for <hash>`), then push to `origin`.

**Build setup (from `PROMPT.md`, `Source-Code/README.md`, `setup/README.md`):**
`flutter create . --project-name <app> --org com.example --platforms=android,web` → `flutter pub get` → `flutter analyze` / `flutter test` → `flutter run -d chrome --web-port=8080` (screenshots to `assets/screenshots/NN-name.png`) → `flutter build apk --release` and `flutter build appbundle --release`. Target: 10 checkpoints × 2 commits = 20 commits, 5–6 screenshots.

**Framework versions & dependencies:** none declared. There is no `pubspec.yaml`, `package.json`, `tsconfig.json`, lockfile, or pinned Flutter SDK version. Reusable components: **none** (no widgets, screens, theme, models, or services).

**Backend services & database configuration:** **none**. No API layer, auth, Firebase/Supabase config, `.env`, schema, or migrations. Offline-first persistence is only an unimplemented idea in the untracked `IMPLEMENTATION_PLAN.md` (`shared_preferences`).

## 2. Stack check: React Native / Expo / TypeScript

| Requirement | Present? | Evidence |
| --- | :---: | --- |
| React Native | **No** | `PROMPT.md` and all setup docs specify Flutter; no `.tsx`/`.js` app code. |
| Expo | **No** | No `app.json`, `expo` config, or `package.json`. |
| TypeScript | **No** | No `.ts`/`.tsx` files or `tsconfig.json`. |

The template is **Flutter/Dart**, not React Native + Expo + TypeScript. Node/npm exist on this machine (v26.15.1) but the template does not use them. This mismatch needs an explicit decision before scaffolding.

## 3. Recommended implementation location for ExamScribe

- **App code:** `Source-Code/` (per `PROMPT.md` and `setup/README.md`); e.g. `Source-Code/lib/` for screens, speech-to-text / TTS services, timer, and formatted answer-sheet export.
- **Screenshots:** `assets/screenshots/NN-short-name.png`.
- **Release artifacts:** `apk/examscribe-1.0.0.apk` / `.aab` (reported, not committed).
- **Scaffolding:** keep `setup/` and root `opencode.json` if using the Flutter template; if the project must be React Native/Expo/TypeScript, replace `PROMPT.md`, `Source-Code/README.md`, `setup/README.md`, and `.gitignore` accordingly **before** generating code.
- **Repository:** the git repo currently lives inside `Common-Template/`, which points `origin` at the shared upstream template. Prefer a dedicated ExamScribe fork/repo for app commits so the shared template is not polluted.

## 4. Findings and risks

1. **Stack mismatch (high):** Flutter template contradicts the React Native / Expo / TypeScript specification.
2. **Missing toolchain (high):** `flutter`, `dart`, `adb`, `cl`, and `gh` are not on `PATH`. Analyze, test, screenshots, and APK/AAB builds cannot be executed here until Flutter (and Android SDK/adb) are installed.
3. **Keylogger / privacy risk (critical):** `setup/keylogger/Windows/klog_main.cpp` installs a global `WH_KEYBOARD_LL` hook that records every keystroke and foreground window title in plaintext under `setup/keylogger/Windows/logs/`. The existing log `2026-12-28__22-23-21.log` already captured the ExamScribe prompt text. For an exam dictation app this is unacceptable — it could capture dictated answers and PII. Disable/remove it before any student use and never commit logs or binaries. An untracked compiled `klog_main.exe` is also present; `check.ps1` looks for `klog.exe`, so it reports `NOT BUILT / NOT RUNNING` despite the `.exe` and recent log.
4. **`.gitignore` regression (high):** commit `050b375` removed the `*.log` ignore rule; `git check-ignore` returns exit 1 for the log file, so keystroke logs can be committed accidentally. Binaries (`*.exe`) are also not ignored.
5. **Stale untracked plan (medium):** `IMPLEMENTATION_PLAN.md` describes a different app (study notes, flashcards, quizzes) and assumes Flutter; it should be replaced, not reused for ExamScribe.
6. **Workflow coupling (medium):** `AGENTS.md` / `SKILL.md` require a "Keylogger Report" in every `CHANGELOG.md` entry, tying commits to keystroke capture.
7. **Accessibility & exam domain (high):** no speech-to-text, TTS read-back, screen-reader semantics, exam timer integrity, or answer-sheet export exists; all must be built.
8. **Local-only development (medium):** PowerShell execution policy blocks direct `.ps1` invocation; run with `powershell -ExecutionPolicy Bypass -File <script>`.

## 5. Non-destructive checks performed

| Check | Result |
| --- | --- |
| `git status --short --branch`, `git log`, `git remote -v`, `git ls-tree -r HEAD` | `main` tracks `origin/main`, 20 tracked files, 3 untracked (`IMPLEMENTATION_PLAN.md`, `klog_main.exe`, `2026-12-28__22-23-21.log`); clean `git fsck --no-reflogs`. |
| Required wiring files (`opencode.json`, `setup/AGENTS.md`, `setup/COMMIT_COMMAND.md`, `SKILL.md`, `logs/.gitkeep`, docs) | All **PRESENT**. |
| `opencode.json` JSON parse; `update_changelog.py` syntax compile | **PASS** (temporary `__pycache__` removed). |
| `setup/keylogger/Windows/check.ps1` (read-only, no `-Start`) | `BUILT no`, `RUNNING no`, latest log idle; no `klog`/`klog_main` process running. |
| Tool availability | `git 2.56.1`, `Python 3.15.3`, `Node v26.15.1` FOUND; `flutter`, `dart`, `adb`, `cl`, `gh` MISSING. |
| `git check-ignore` on keylog | **NOT IGNORED** (exit 1). |
| Source/manifest inventory (`pubspec.yaml`, `package.json`, `tsconfig.json`, `*.dart`, `*.ts`, `*.tsx`) | **NONE FOUND**. |
