# ExamScribe — System Architecture

- **Version:** 1.0 (Design only; no application implementation in this document)
- **Date:** 2026-12-28
- **Requirements baseline:** `REQUIREMENTS.md` (UR/WF/FR/NFR/A11Y/VI/OFF/SEC IDs referenced below)
- **Template baseline:** `INSPECTION_REPORT.md` (Common-Template is currently Flutter-only and empty)

## 1. Design decisions and template adaptation

The target stack is **React Native + Expo + TypeScript** (client), **Python FastAPI** (REST API), **Supabase PostgreSQL + Supabase Auth** (system of record), and **SQLite** (local offline store).

**Core principle — local-authoritative exam, cloud-authoritative administration:** during an exam the device's SQLite database is the source of truth for questions, answers, timer state and audit events. All critical examination functions (listen, dictate, read-back, correction, timer, formatted answer sheet, submission receipt) complete locally with **zero network dependency** (OFF-01, OFF-02). The REST API and Supabase provide exam-package distribution, staff authentication, submission collection, cross-device verification, audit archive and retention — never a runtime dependency for answering.

**Adapting the Common Template (design-level plan; not executed here):**

| Template path | Current state | Required adaptation |
| --- | --- | --- |
| `Source-Code/` | Empty Flutter README | Expo + React Native + TypeScript app (`package.json`, `app.json`, `tsconfig.json`, `app/`, `src/`); replace `Source-Code/README.md`. |
| `PROMPT.md` | Flutter 5-step prompt, `flutter create`, `flutter build apk/appbundle` | Rewrite to Expo workflow (`npx expo start`, `eas build`, `expo export`), TypeScript and RN testing. |
| `setup/README.md`, `setup/AGENTS.md` | Flutter/keylogger instructions | Update folder contract and remove keylogger dependency from changelog workflow (SEC-06). |
| `setup/keylogger/` | Global `WH_KEYBOARD_LL` keylogger + untracked `.exe` and `.log` | **Remove/disable entirely** before any candidate use; changelog entries must not require keystroke logs. |
| `.gitignore` | `*.log` rule removed in `050b375` | Restore `*.log`, `*.exe`, `node_modules/`, `.expo/`, `dist/`, `*.db`, `*.sqlite`, `.env*`, `__pycache__/`. |
| `apk/`, `assets/screenshots/` | Flutter artifacts | Keep folder contract; `apk/` holds signed Android AAB/APK from EAS; `assets/` holds dev screenshots and app visuals. |
| `opencode.json` | Nested skill wiring | Keep root wiring; update instructions/commands to the RN/FastAPI workflow. |
| `backend/` (new) | Does not exist | Python FastAPI service, Alembic migrations, Pydantic schemas, tests, `requirements.txt`/`pyproject.toml`. |
| `supabase/` (new) | Does not exist | SQL migrations, RLS policies, seed data, storage bucket policies. |

Secrets, signing keys and `.env` files are never committed. Staff credentials and candidate PII never enter client source or logs.

## 2. High-level architecture diagram

```mermaid
flowchart LR
  subgraph Device["Candidate Device - Expo / React Native / TypeScript"]
    UI["Accessible UI Layer<br/>Expo Router screens, RN components<br/>TalkBack / VoiceOver announcements"]
    Session["Exam Session Controller<br/>state machine, monotonic timer<br/>offline authority"]
    Voice["Voice Processing<br/>on-device STT + TTS, VAD<br/>command grammar, read-back"]
    LocalDB[("SQLite + Secure Store<br/>questions, answers, settings<br/>audit outbox, encryption keys")]
    Files["Encrypted Local Files<br/>signed exam packages<br/>PDF + text answer sheets"]
    Sync["Sync Engine<br/>outbox queue, idempotency<br/>conflict resolution"]
    Sheet["Answer Sheet Generator<br/>ordered formatting, SHA-256"]
    UI --> Session
    UI --> Voice
    Session --> LocalDB
    Voice --> LocalDB
    Session --> Sheet
    Sheet --> Files
    Sync --> LocalDB
    Sync --> Files
  end

  subgraph API["Backend - Python FastAPI REST API"]
    Router["API Layer<br/>/v1 routers, Pydantic v2<br/>RFC 7807 errors, rate limits"]
    AuthZ["Supabase JWT Verifier<br/>JWKS + RBAC"]
    PkgSvc["Package Service<br/>sign, verify, checksum<br/>language pack manifest"]
    SubSvc["Submission Service<br/>validate, hash, receipt<br/>retention"]
    AuditSvc["Audit & Sync Service<br/>outbox ingest, conflict log"]
    Repo["Async Repository Layer<br/>SQLAlchemy 2.0 + asyncpg"]
    Router --> AuthZ
    Router --> PkgSvc
    Router --> SubSvc
    Router --> AuditSvc
    Router --> Repo
  end

  subgraph Cloud["Supabase Cloud"]
    DB[("PostgreSQL<br/>RLS enabled")]
    Auth[("Supabase Auth<br/>staff + candidate identities")]
    Storage[("Storage Buckets<br/>signed packages, final sheets")]
  end

  Sync -- "HTTPS REST when online<br/>local file export when offline" --> Router
  UI -- "staff sign-in only" --> Auth
  AuthZ -- "JWKS" --> Auth
  Repo --> DB
  PkgSvc --> Storage
  SubSvc --> Storage
  AuditSvc --> DB
```

### Exam session state machine

```mermaid
stateDiagram-v2
  [*] --> DeviceSetup
  DeviceSetup --> Ready: checks PASS
  Ready --> Active: proctor authorizes start
  Active --> Active: dictate / read-back / autosave (<= 5 s)
  Active --> Review: candidate reviews answers
  Active --> Locked: timer 00:00 or proctor force-submit
  Review --> Locked: confirmed submission
  Locked --> Submitted: answer sheet + SHA-256 generated
  Submitted --> Queued: offline / sync unavailable
  Submitted --> Synced: REST sync accepted
  Queued --> Synced: connectivity restored
  Synced --> [*]
```

## 3. Frontend modules (Expo / React Native / TypeScript)

Target folder contract inside `Source-Code/` (Expo Router file-based routing):

```text
Source-Code/
├── app.json                      # Expo config, permissions, EAS project id
├── package.json                  # expo, react-native, typescript, expo-router, expo-sqlite
├── tsconfig.json
├── app/                          # Expo Router routes
│   ├── _layout.tsx               # root provider, lock/kiosk guard, theme
│   ├── index.tsx                 # readiness / role entry
│   ├── setup/                    # S1 device + accessibility check, S3 package import
│   ├── proctor/                  # R2 auth, package load, session start, collection
│   └── exam/
│       ├── _layout.tsx           # active session guard + timer provider
│       ├── question.tsx          # S5/S6 listen + dictate
│       ├── review.tsx            # S8 review all answers
│       └── submitted.tsx         # S10/S11 receipt + export
├── src/
│   ├── components/               # AccessibleButton, StatusAnnouncer, TimerBanner,
│   │                             # QuestionCard, ListeningIndicator, ConfirmDialog
│   ├── domain/                   # Pure TS: examStateMachine, timerMath, formatting,
│   │                             # commandGrammar, validation (unit-tested offline)
│   ├── services/
│   │   ├── db/                   # SQLite schema, migrations, repositories
│   │   ├── voice/                # sttEngine, ttsEngine, vad, audioSession, commands
│   │   ├── exam/                 # sessionService, autosaveService, packageVerifier
│   │   ├── sheet/                # answerSheetService, pdfRenderer, checksum
│   │   ├── sync/                 # syncEngine, outbox, conflictResolver, apiClient
│   │   ├── auth/                 # staffAuthService (Supabase Auth via REST)
│   │   └── errors/               # errorClassifier, recoveryPolicies, userMessages
│   ├── state/                    # Zustand stores: sessionStore, a11yStore, syncStore
│   ├── theme/                    # Material 3-inspired light/dark tokens, >= 4.5:1
│   ├── i18n/                     # exam language + prompts + voice command locales
│   └── platform/                 # kioskMode, secureStore, fileProtection, permissions
└── assets/                       # icons, fonts, audio cues
```

| Module | Responsibility | Key requirements |
| --- | --- | --- |
| **Accessible UI** | Large-target (>= 48 dp), screen-reader-labelled screens; spoken + visual status for listening, saving, time warnings, errors. | A11Y-01–09, NFR-06 |
| **Exam Session Controller** | Pure state machine (see diagram), question index, revision counter, monotonic timer deadline, lock enforcement. | WF-4.1, WF-8.1, FR-06, SEC-07 |
| **Voice Processing** | On-device STT/TTS orchestration, VAD turn-taking, punctuation + command grammar, barge-in, no audio persistence. | VI-01–10, WF-6.1, WF-7.1 |
| **SQLite Repositories** | Typed CRUD for local questions, answers, settings, audit outbox; transactional autosave. | FR-07, OFF-03, OFF-07 |
| **Package Verifier** | Signature + SHA-256 check of signed exam package before any question is spoken; expiry and language-pack check. | WF-3.1, SEC-03, OFF-04 |
| **Answer Sheet Generator** | Deterministic question-order formatting, PDF + UTF-8 text, session metadata, SHA-256 hash, receipt. | WF-9.1–11.1, FR-08–09, SEC-10 |
| **Sync Engine** | Outbox drain when online, idempotent submission, conflict reporting, never auto-transmits answers without explicit staff action. | OFF-03, SEC-11, FR-09 |
| **Error/Recovery Layer** | Classifies errors, emits spoken + visual messages, saves state, retries without resetting timer. | FR-13, A11Y-05 |

## 4. Backend modules (Python FastAPI)

```text
backend/
├── pyproject.toml                # fastapi, uvicorn, sqlalchemy, asyncpg, alembic,
│                                 # pydantic-v2, pyjwt, cryptography, httpx, pytest
├── alembic.ini / migrations/     # versioned PostgreSQL schema
├── app/
│   ├── main.py                   # app factory, CORS, exception handlers, /v1 router
│   ├── config.py                 # pydantic-settings, env-only secrets
│   ├── db/
│   │   ├── session.py            # async engine + session dependency
│   │   └── base.py               # declarative base
│   ├── models/                   # SQLAlchemy ORM entities (section 5)
│   ├── schemas/                  # Pydantic v2 request/response + RFC 7807 problem
│   ├── security/
│   │   ├── supabase_jwt.py       # JWKS verification, issuer/audience/expiry checks
│   │   ├── rbac.py               # role dependencies (staff, admin, proctor)
│   │   └── signing.py            # Ed25519 package signing + SHA-256 checksums
│   ├── routers/
│   │   ├── health.py             # GET /v1/health
│   │   ├── auth.py               # GET /v1/me, session context
│   │   ├── exams.py              # exam metadata, question sets (staff only)
│   │   ├── packages.py           # build/download signed exam packages
│   │   ├── sessions.py           # create session, authorize start, sync events
│   │   ├── submissions.py        # submit, receipt, checksum verification
│   │   └── audit.py              # append-only audit ingest and export
│   └── services/
│       ├── package_service.py    # bundle + sign + manifest (deadline, lang, hash)
│       ├── submission_service.py # validate hash, store sheet, lock session
│       ├── audit_service.py      # append-only log, PII/answer-text redaction
│       └── retention_service.py  # deletion/anonymization jobs
└── tests/                        # AuthZ, tampering, idempotency, conflict tests
```

| Module | Responsibility |
| --- | --- |
| **Supabase JWT Verifier + RBAC** | Verifies Supabase Access Tokens against project JWKS; enforces `admin`/`proctor` claims on every route; no trust in client-supplied role fields (SEC-01). |
| **Package Service** | Builds immutable exam bundles containing questions, duration, language(s), server-signed start/deadline policy and SHA-256 manifest; stores bundle in Supabase Storage for pre-exam download (SEC-03, SEC-07). |
| **Submission Service** | Accepts final answer sheet + local hash, recomputes checksum, marks session locked/submitted, issues a signed receipt; rejects post-lock edits (WF-10.1, SEC-10). |
| **Audit & Sync Service** | Ingests idempotent audit/sync batches, detects gaps or tampering via sequence numbers and hash chaining, never stores answer text or raw audio (SEC-09, SEC-14). |
| **Retention Service** | Scheduled deletion of submissions/audit events per institution policy, cascading storage cleanup (SEC-11). |

## 5. Database entities

### 5.1 Supabase PostgreSQL (system of record, RLS enabled)

| Entity | Key fields | Keys / constraints | Purpose |
| --- | --- | --- | --- |
| `institutions` | `id`, `name`, `timezone`, `retention_days` | PK `id` | Tenant/config boundary. |
| `profiles` | `id` (Supabase Auth UID), `institution_id`, `role` (`candidate`/`proctor`/`admin`/`support`), `display_name`, `candidate_code` | PK `id`, FK institution, unique `(institution_id, candidate_code)` | Role mapping; RLS restricts self-read and staff read. |
| `exams` | `id`, `institution_id`, `title`, `duration_seconds`, `language_codes[]`, `question_count`, `status`, `created_by`, `created_at` | PK `id`, FK institution/profile | Exam definition. |
| `questions` | `id`, `exam_id`, `order_index`, `prompt_text`, `marks`, `question_type` | PK `id`, FK exam, unique `(exam_id, order_index)` | Question content; RLS: only staff read full text; candidate gets it via signed package. |
| `exam_packages` | `id`, `exam_id`, `version`, `signature`, `manifest_sha256`, `storage_path`, `valid_from`, `expires_at`, `created_at` | PK `id`, FK exam, unique `(exam_id, version)` | Immutable signed bundles distributed offline. |
| `exam_sessions` | `id`, `exam_id`, `candidate_id`, `proctor_id`, `package_id`, `status` (`authorized`/`active`/`locked`/`submitted`), `authorized_at`, `deadline_at`, `submitted_at`, `local_revision`, `server_hash` | PK `id`, FKs, index `(exam_id, candidate_id)` | Attempt lifecycle; `deadline_at` is the authoritative limit. |
| `submissions` | `id`, `session_id`, `answer_sheet_sha256`, `pdf_storage_path`, `text_storage_path`, `question_count`, `answered_count`, `submitted_at`, `signature` | PK `id`, unique `session_id`, FK session | Final immutable answer sheet + receipt. |
| `audit_events` | `id` (bigserial), `session_id`, `actor_id`, `event_type`, `event_metadata` JSONB (no answer text), `device_ts`, `server_ts`, `prev_hash`, `event_hash` | PK `id`, index `(session_id, id)` | Append-only hash-chained audit log (SEC-09). |
| `sync_batches` | `id`, `session_id`, `idempotency_key`, `received_at`, `status`, `conflict_detail` | PK `id`, unique `idempotency_key` | Idempotent outbox ingest. |
| `device_registrations` | `id`, `candidate_id`, `device_fingerprint`, `approved_by`, `approved_at`, `revoked_at` | PK `id`, FK profile | Institution-approved exam devices (SEC-08). |

**RLS policy summary:** candidates can read only their own `exam_sessions`/`submissions`; proctors can read sessions for their institution and write `audit_events`/`sync_batches`; only admins can write `exams`, `questions`, `exam_packages` and execute retention deletes. Client uses user JWT; backend uses service role only for explicitly audited server-side operations.

### 5.2 Local SQLite (offline source of truth)

| Table | Key fields | Purpose |
| --- | --- | --- |
| `exam_package_local` | `package_id`, `exam_id`, `version`, `signature`, `manifest_sha256`, `questions_json`, `deadline_at`, `language_code`, `installed_at` | Verified offline question paper + signed deadline. |
| `session_local` | `session_id`, `candidate_code`, `exam_id`, `status`, `started_at_monotonic`, `deadline_at`, `revision`, `locked_reason`, `last_saved_at` | Offline session + clock-tamper-resistant timer state. |
| `answer_local` | `session_id`, `question_id`, `order_index`, `text`, `revision`, `updated_at`, `confirmed_by_candidate` | Dictated answer per question; autosaved <= 5 s. |
| `audit_outbox` | `id`, `session_id`, `event_type`, `metadata_json`, `device_ts`, `sequence_no`, `synced_at`, `event_hash` | Offline append-only events, hash-chained, drained on sync. |
| `accessibility_profile` | `profile_id`, `speech_rate`, `voice_id`, `input_mode`, `vad_timeout_ms`, `font_scale`, `contrast_mode`, `punctuation_verbosity` | Persisted accommodations. |
| `sync_queue` | `id`, `entity_type`, `entity_id`, `op`, `payload_json`, `idempotency_key`, `attempts`, `next_retry_at`, `last_error_code` | Resumable, idempotent REST sync operations. |
| `kv_meta` | `key`, `value` | Schema version, encryption key wrapper ID, last successful sync cursor. |

Encryption keys live in `expo-secure-store` (iOS Keychain / Android Keystore); `android/local.properties` and all `.env` files are excluded from Git.

## 6. API communication (REST)

Base URL `/v1`, JSON over TLS 1.3, Supabase Bearer JWT for staff endpoints, `Idempotency-Key` header on mutating sync/submit calls, `If-Match: <revision>` on session updates. Errors follow RFC 7807 `application/problem+json` with `type`, `title`, `status`, `code`, `detail`, `retryable`, and `spoken_message` for accessible audio display.

| Method | Path | Actor | Purpose | Offline behaviour |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | any | Liveness/readiness | Not required for exam |
| `GET` | `/me` | staff | Validate JWT + role | Cached profile |
| `GET` | `/exams` | proctor/admin | List exams | Cached manifest |
| `GET` | `/exams/{id}/package` | proctor/admin | Download signed package (manifest + questions + signature) | Preloaded before exam; served from SQLite |
| `POST` | `/packages/verify` | proctor/admin | Server-side signature/checksum check | Optional local verification always runs |
| `POST` | `/sessions` | proctor | Create session, bind candidate + package | Session created locally if offline, queued |
| `POST` | `/sessions/{id}/authorize` | proctor | Authorize start; returns signed `deadline_at` | Requires proctor presence; local fallback uses package duration + monotonic clock |
| `POST` | `/sessions/{id}/sync` | candidate device | Batched answers, audit events, revision check; idempotent | Queued in `sync_queue` / `audit_outbox` |
| `POST` | `/sessions/{id}/submit` | candidate device | Final answer sheet + checksum; locks session | Generated locally first; queued for staff collection |
| `GET` | `/sessions/{id}/receipt` | proctor/admin | Verify checksum and retrieve receipt | Printed/spoken local receipt available offline |
| `POST` | `/audit-events` | staff/device | Append-only audit batch | Outbox drains when online |
| `DELETE` | `/sessions/{id}` | admin | Retention deletion | Local deletion by admin action |

**Sync and conflict rules:**
1. **Pre-exam:** proctor downloads package and verifies signature + language packs while online or from a pre-staged local file; the exam can then run with the network disabled (OFF-01).
2. **During exam:** device writes to SQLite only; no automatic upload of dictated answers (OFF-03). Non-answer audit events may sync opportunistically only if explicitly enabled by policy.
3. **After submission:** explicit staff action exports/transfers the answer sheet and receipt; if connectivity is available, `POST /sessions/{id}/submit` uses `Idempotency-Key = session_id` so retries never duplicate.
4. **Conflicts:** `409 Conflict` with current server revision and `conflict_detail`; since submitted sessions are immutable, server state wins for locked sessions and local receipt is preserved for dispute resolution; no silent overwrite of candidate answers.
5. **Retries:** exponential backoff with jitter (1 s → 60 s cap, max 5 attempts then staff-visible error); queued operations survive app restart and reboot.

## 7. Local storage and voice processing

### Local storage
- **SQLite** (`expo-sqlite`) with WAL mode, schema versioning via `PRAGMA user_version` migrations, transactional autosave, and indexes on `(session_id, question_id)` and `(sequence_no)`.
- **Encryption:** answer text and question JSON are encrypted at rest with AES-256-GCM using a key wrapped in `expo-secure-store` / platform Keystore; if full-DB SQLCipher is required, ship an EAS custom dev client with a native SQLCipher module (`expo-sqlite` alone does not provide SQLCipher). OS file protection is enabled for package and PDF files.
- **Files:** signed packages and generated PDF/text answer sheets in the app's private `expo-file-system` directory; no world-readable exports.
- **Deletion:** admin action deletes SQLite rows, wrapped key, package files, PDFs and outbox in one transaction, then verifies zero residual answer text (SEC-11).

### Voice processing pipeline
```text
Mic permission -> AudioSession (expo-audio / native) -> VAD / push-to-talk gate
  -> On-device STT (Whisper.cpp / Vosk / Android offline SpeechRecognizer)
  -> Command & punctuation grammar -> Normalizer -> SQLite autosave
  -> TTS read-back (expo-speech) with barge-in and rate control
```

- **STT:** on-device only by default; raw audio is held in memory during a dictation turn and discarded immediately after transcription — zero audio files (VI-10, OFF-02, SEC-05). Android is the primary offline target; iOS offline STT engine capability must be validated on the approved device list before iOS rollout.
- **TTS:** `expo-speech` with configurable rate 0.75×–2.0×, voice and question/answer delimiters; announcements for state changes, timers and errors (VI-07, A11Y-06).
- **Turn-taking:** hands-free VAD (1.5–4 s configurable silence timeout) or push-to-talk; TTS muted while capturing to prevent self-triggering; barge-in stops playback within 1 s (VI-01, VI-05, VI-06).
- **Command grammar:** deterministic parser for the VI-02 command set plus spoken punctuation; low-confidence or unknown utterances prompt repetition and never silently write text (VI-09); destructive actions require spoken confirmation (VI-08).
- **Language packs:** versioned offline STT/TTS packs verified in S1 readiness checks; missing pack blocks exam start (OFF-04, FR-14).

## 8. Error handling and resilience

| Error class | Detection | Client behaviour | Backend behaviour |
| --- | --- | --- | --- |
| **Offline / network** | Connectivity probe, request timeout | Continue exam normally; enqueue sync; announce "Offline - answers saved on device" | N/A until reconnect |
| **Package tampering / expiry** | Signature + SHA-256 mismatch | Block start, spoken + visual error, log security event | Reject package request, audit event |
| **Mic / STT / TTS failure** | Permission denied, engine init error, silence timeout | Spoken + visual error, pause turn, preserve text, offer retry; never reset timer (FR-13) | N/A |
| **Autosave / storage full** | SQLite write error, low disk | Retry bounded, alert candidate + proctor, keep text in memory and re-attempt on navigation | N/A |
| **Timer expiry / crash / reboot** | Monotonic deadline in `session_local` | Auto-lock at 00:00, generate answer sheet from last committed text, restore on relaunch (OFF-07, SEC-07) | Reject post-deadline sync/submit |
| **Auth failure / expired JWT** | 401/403 | Block staff action only; active candidate session continues offline | Log denied attempt, require re-auth |
| **HTTP 409 conflict** | Revision mismatch | Show/spoken conflict notice; preserve local receipt; staff resolves | Return server revision + conflict detail |
| **5xx / timeout** | Retryable problem code | Backoff + jitter up to 5 attempts, then staff-visible failure; no data loss | Structured server logs without answer text |

All errors map to user-facing messages in both spoken and visual form (A11Y-05, SEC-14), are classified as retryable or terminal, and are written to `audit_outbox` without answer content or audio.

## 9. Traceability and risks

| Requirements | Architectural guarantee |
| --- | --- |
| WF-3.1, SEC-03, OFF-01–07 | Signed offline package, SQLite authority, on-device STT/TTS, outbox sync |
| WF-4.1, WF-10.1, SEC-07 | Monotonic timer + server-signed `deadline_at`, local auto-lock at 00:00 |
| FR-07, OFF-07 | Transactional autosave <= 5 s, WAL SQLite, crash/reboot recovery |
| FR-08–09, WF-9.1–11.1, SEC-10 | Deterministic local sheet generator + SHA-256 receipt + idempotent submit |
| A11Y-01–09 | Accessible RN component library, screen-reader announcer, non-voice equivalents |
| VI-01–10 | On-device voice pipeline, command grammar, no audio persistence |
| SEC-01, SEC-06, SEC-08–14 | Supabase JWT + RLS + RBAC, no keylogger/telemetry, kiosk guard, hash-chained audit, retention deletion |

**Key architectural risks:**
1. **Template stack mismatch:** Common Template is Flutter; adapting `PROMPT.md`, `setup/` and `Source-Code/` to Expo/TypeScript is a prerequisite before any code (see section 1).
2. **Keylogger in template:** `setup/keylogger/` must be removed/disabled and `*.log` restored to `.gitignore` (SEC-06); untracked `klog_main.exe` and the captured prompt log must never be committed.
3. **Offline STT parity:** on-device STT quality and iOS availability vary by device; Android-first with a validated device list mitigates WER and privacy risk.
4. **SQLite encryption:** `expo-sqlite` lacks built-in SQLCipher; application-level AES-GCM or an EAS custom native module is required to meet SEC-04.
5. **Clock tampering:** a fully offline device can only detect, not prevent, OS-clock manipulation; signed package deadlines, monotonic elapsed time and post-sync server `deadline_at` checks detect anomalies (SEC-07).
6. **Offline answer collection:** if the device cannot reach the API at collection time, staff must verify the local SHA-256 receipt and transfer the PDF/text file physically; chain-of-custody depends on institutional procedure.

## 10. Suggested implementation sequence (design only)

1. **T0 — Template conversion:** replace Flutter scaffolding with Expo/TS skeleton, update `PROMPT.md`/`opencode.json`, remove keylogger, restore `.gitignore`.
2. **T1 — Offline core:** SQLite schema/migrations, pure TS state machine, monotonic timer, signed package verifier.
3. **T2 — Voice & accessibility:** on-device STT/TTS, command grammar, read-back, WCAG 2.2 AA UI.
4. **T3 — Answer sheet & receipt:** PDF/text formatter, SHA-256, local export, kiosk lock.
5. **T4 — Backend & Supabase:** migrations + RLS, FastAPI routers, JWT/RBAC, package signing, submission/audit services.
6. **T5 — Sync & recovery:** outbox/idempotency, conflict handling, crash/reboot and offline end-to-end tests per `REQUIREMENTS.md` section 9.
