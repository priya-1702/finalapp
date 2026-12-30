# IMPLEMENTATION_PLAN.md — ExamScribe

> Status: Draft awaiting approval before writing any application code.

## 1. Goal (from Statement & Outcome)

- **Statement (assumed — please confirm):** ExamScribe is an offline-first mobile study and exam-preparation app for students to organize subjects, create exam notes/flashcards, run timed practice quizzes, and track readiness progress.
- **Outcome (assumed — please confirm):** Opening the app launches directly into a Material 3 dashboard (light + dark theme, no login required) with bottom navigation, sample/offline-persisted study data, interactive notes and flashcards, timed quiz sessions, and saved progress metrics.

## 2. Screens & Bottom Navigation

### Bottom Navigation Items (4 tabs)
1. **Home** — Study dashboard with exam countdown, daily goal ring, quick-resume card, and subject overview.
2. **Notes** — Searchable list of subject-tagged exam notes with create/edit/delete support.
3. **Practice** — Flashcard decks and timed practice quiz runner with instant feedback and score summary.
4. **Progress** — Local analytics showing quiz accuracy, completed sessions, streak count, and subject readiness.

### Secondary / Modal Screens
- **Note Editor** — Create or edit a rich plain-text exam note with title, subject tag, and body.
- **Quiz Session** — Active timed question view with progress bar, answer selection, and result summary.
- **Settings (AppBar action)** — Theme mode toggle (System / Light / Dark), daily goal target, and local data reset.

## 3. Data Model & Local Persistence (Offline-First)

- **Approach:** Offline-first local persistence using `shared_preferences` (JSON-encoded collections for lightweight portability across Android and Web) with an abstract repository layer so it can be swapped for `sqflite` / `hive` later if needed.
- **Core Models (`lib/models/`):**
  - `Subject` — `id`, `name`, `colorHex`, `examDate`
  - `NoteItem` — `id`, `subjectId`, `title`, `content`, `updatedAt`
  - `QuizQuestion` — `id`, `subjectId`, `prompt`, `options`, `correctIndex`, `explanation`
  - `QuizAttempt` — `id`, `subjectId`, `score`, `total`, `durationSeconds`, `completedAt`
  - `AppSettings` — `themeMode`, `dailyGoalMinutes`

## 4. Theme & `lib/` Folder Structure

- **Theme:** Material 3 (`useMaterial3: true`), `ColorScheme.fromSeed` with cohesive **light** and **dark** palettes, system/manual toggle, accessible contrast, and consistent spacing/typography tokens.

```text
Source-Code/lib/
├── main.dart
├── app.dart
├── theme/
│   └── app_theme.dart
├── models/
│   ├── subject.dart
│   ├── note_item.dart
│   ├── quiz_question.dart
│   └── quiz_attempt.dart
├── data/
│   ├── local_storage_service.dart
│   └── seed_data.dart
├── providers/
│   └── app_state.dart
├── widgets/
│   ├── summary_card.dart
│   ├── subject_chip.dart
│   └── empty_state.dart
└── screens/
    ├── home_shell.dart
    ├── dashboard_screen.dart
    ├── notes_screen.dart
    ├── note_editor_screen.dart
    ├── practice_screen.dart
    ├── quiz_session_screen.dart
    ├── progress_screen.dart
    └── settings_screen.dart
```

## 5. Milestones (M1 – M6)

| Milestone | Delivers | Screenshot | Verification |
| :--- | :--- | :--- | :--- |
| **M1** | App shell, Material 3 light/dark theme, bottom navigation (4 tabs), placeholder screens | `assets/screenshots/01-app-shell.png` | `flutter analyze`, `flutter test` |
| **M2** | Data models, `seed_data.dart`, offline-first `LocalStorageService`, and `AppState` | `assets/screenshots/02-dashboard.png` | `flutter analyze`, `flutter test` |
| **M3** | Dashboard screen (exam countdown, daily goal, subject cards, quick actions) | `assets/screenshots/03-dashboard-data.png` | `flutter analyze`, `flutter test` |
| **M4** | Notes list, search/filter by subject, and Note Editor (create/edit/delete persisted locally) | `assets/screenshots/04-notes.png` | `flutter analyze`, `flutter test` |
| **M5** | Practice tab with subject quiz decks, timed Quiz Session runner, and score summary | `assets/screenshots/05-practice-quiz.png` | `flutter analyze`, `flutter test` |
| **M6** | Progress analytics screen, Settings (theme toggle + reset data), and final polish | `assets/screenshots/06-progress-settings.png` | `flutter analyze`, `flutter test` |

## 6. Verification Strategy

- After every milestone:
  1. Run `flutter analyze` (target: 0 errors).
  2. Run `flutter test` (widget + unit tests passing).
  3. Capture one real screenshot of the running app into `assets/screenshots/NN-short-name.png`.
  4. Commit via the commit progression workflow (`change` commit + `docs(changelog)` commit).

## 7. Risks & Open Questions

- **Environment blocker:** As found in Step 1, `flutter` and `adb` are **not currently installed / on `PATH`**. Steps 3–5 (running `flutter create`, `analyze`, `test`, screenshots, and APK/AAB builds) require Flutter to be installed on this machine.
- **Statement & Outcome placeholders:** `PROMPT.md` did not include a filled-in Statement/Outcome; please confirm if **ExamScribe** should focus on notes + flashcards + timed quizzes as drafted above, or adjust any features.
- **Repository location:** The git repo is inside `Common-Template/` rather than the outer `examscribe-app/` folder.
