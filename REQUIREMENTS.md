# ExamScribe — Software Requirements Specification

- **Domain:** Accessibility
- **Version:** 1.0 (Draft for review; no implementation in this document)
- **Date:** 2026-12-28
- **Problem:** Visually impaired students may need assistance to write examination answers.
- **Solution:** A digital, voice-based examination assistant that lets students listen to questions, dictate answers, review responses through read-back, and generate formatted answer sheets within the allotted exam time.
- **Outcome:** Visually impaired students complete exams independently by dictation; read-back enables correction; formatted answer sheets are produced before the time limit so assessment is fair.
- **Stack note:** Requirements are technology-agnostic. See `INSPECTION_REPORT.md` for the Common-Template stack mismatch (Flutter template vs. React Native / Expo / TypeScript) and offline/keylogger risks that constrain design.

## 0. Scope, assumptions and definitions

**In scope:** single-candidate exam sitting on a school-provided device, question-paper delivery via signed offline exam package, voice dictation and read-back, timed answering, formatted answer-sheet export/submission, and local audit trail.

**Assumptions (to confirm):**
- A1: One candidate per device; internet may be unavailable for the entire sitting.
- A2: On-device speech-to-text (STT) and text-to-speech (TTS) for the exam language(s) are preinstalled before exam day.
- A3: Exam questions and time limits arrive in a signed exam package loaded by an invigilator/administrator.
- A4: Device has a working microphone and headphones/speaker; noise level is typical of a quiet exam room.
- A5: Answer sheets are exported as PDF plus plain text/Braille-ready text; printing is handled externally by the institution.

**Definitions:** *Exam package* = signed, encrypted bundle of questions, metadata, duration and allowed language(s). *Answer sheet* = ordered, formatted transcript of all answered questions with candidate/session identifiers. *Read-back* = TTS playback of a question or the candidate's dictated answer. *Session* = one candidate's timed attempt for one exam.

---

## 1. User roles

| Role | Description | Permissions |
| --- | --- | --- |
| **R1 — Candidate (visually impaired student)** | Primary user; takes the exam independently by voice. | Start/submit own session, navigate questions, listen/repeat, dictate/edit answers, read back, view remaining time via audio, export own receipt. Cannot alter exam duration, question content, or system settings. |
| **R2 — Invigilator / Proctor** | Supervises the room, verifies identity, loads exam packages, starts/ends sessions, collects answer sheets. | Load/verify signed exam packages, authenticate candidate, authorize session start, pause/resume only with recorded reason (where policy allows), force-submit at closing time, collect and verify exported answer sheets, view audit log. Cannot edit candidate answers. |
| **R3 — Exam Administrator / Teacher** | Prepares exams, manages packages, reviews submitted answer sheets. | Create/import question papers and answer-sheet templates, sign packages, configure duration/languages, review/grade exported answer sheets, archive/delete records per retention policy. Cannot modify a submitted attempt's answers. |
| **R4 — Support / Accessibility Officer (optional)** | Assists with device setup and accommodation profiles before the exam. | Configure accessibility preferences (speech rate, voice, input mode, contrast, screen-reader settings) on the device; no access to live answers or question content once the session is locked. |

**Acceptance criteria**
- **UR-1.1:** Given a logged-in R1, when R1 requests an admin or invigilator action (e.g., extending time, changing question content), then the action is denied and an audible denial message is spoken within 1 s.
- **UR-1.2:** Given R2 or R3, when they attempt to edit a submitted answer, then the attempt is rejected and the audit log records the rejection.
- **UR-1.3:** Role checks are enforced locally on every privileged action (no reliance on UI hiding); 100% of privileged actions in the test matrix are denied for unauthorized roles.

---

## 2. Complete examination workflow

```text
Pre-exam setup -> Identity & readiness check -> Package verification -> Session start
   -> [Question listen -> Answer dictate -> Read-back & correct -> Confirm] (repeat per question)
   -> Review all answers -> Generate formatted answer sheet -> Submit & lock
   -> Receipt + invigilator collection -> Archive / retention
```

| Stage | Actor | Entry condition | Actions | Exit condition / AC |
| --- | --- | --- | --- | --- |
| **S1 — Device & accessibility setup** | R4 / R2 | Device powered, app installed | Verify mic, speaker/headphones, TTS/STT language packs, screen reader, battery ≥ 20%, storage ≥ 200 MB free; set candidate accommodations (speech rate, hands-free mode, contrast, font size). | **WF-1.1:** Readiness check completes in ≤ 30 s and reports PASS/FAIL for each item via speech + display; exam start is blocked if mic, TTS, STT or battery checks fail. |
| **S2 — Candidate authentication** | R1 + R2 | S1 passed | R2 verifies candidate identity (roll number/ID + proctor confirmation); R1 confirms readiness by voice or accessible input. | **WF-2.1:** Session is bound to a unique candidate ID and start timestamp; no session can begin without both verifications. |
| **S3 — Exam package load & verification** | R2 / R3 | Authenticated staff | Select signed exam package; app verifies signature, checksum, expiry, language availability and question count. | **WF-3.1:** Tampered/expired/incomplete package is rejected with a spoken error and cannot start; valid package loads ≤ 5 s and announces exam title, question count and duration. |
| **S4 — Session start & timer** | R2 authorizes, R1 confirms | S2 + S3 passed | Start monotonic countdown; announce total duration and first question; lock privileged settings. | **WF-4.1:** Timer starts only upon explicit authorization, persists across app restart/device reboot, and reaches 00:00 at the configured duration ± 5 s over a 60-minute test. |
| **S5 — Question presentation** | R1 | Active session | Auto-read current question on navigation, with repeat, pause/resume, skip, jump-to-question and speech-rate control; questions are also visible as text. | **WF-5.1:** Every question is reachable by next/previous/jump commands; repeat and rate controls work with ≤ 1 s spoken response and never modify answer content. |
| **S6 — Answer dictation** | R1 | Question presented | Dictate answer by voice; insert spoken punctuation/structure commands; pause dictation; correct via voice commands; autosave continuously. | **WF-6.1:** Dictated text is committed to the question's answer field within 3 s of end-of-speech (quiet room, on-device STT); autosave occurs ≤ 5 s after any change and survives forced app termination. |
| **S7 — Read-back & correction** | R1 | Answer exists | Request read-back of current answer or full paper; correct/replace/delete via voice commands; explicit confirmation before destructive edits or erasure. | **WF-7.1:** Read-back starts ≤ 1 s after request, reads exact saved text (100% fidelity for ASCII/UTF-8 test scripts), and each correction updates the saved answer within 3 s. |
| **S8 — Full review** | R1 | Before submission | System announces answered/unanswered/skipped counts; candidate can revisit any question and re-dictate until timer expires. | **WF-8.1:** Review summary lists answered/unanswered/skipped counts with 100% accuracy against stored answers; candidate can return to any question in ≤ 3 spoken steps. |
| **S9 — Format answer sheet** | App | Review complete or timer expiry | Format answers in question order with question numbers, candidate/session identifiers, timestamps and clean punctuation/capitalization; generate PDF + plain text. | **WF-9.1:** Generated sheet contains every answered question in exact order, no cross-question text leakage, and renders/reads correctly in ≤ 10 s for a 20-question paper. |
| **S10 — Submission & lock** | R1 / R2 | S9 complete or timer 00:00 | Candidate confirms submission (or system auto-submits at 00:00); session is locked, final answer sheet is hashed, stored and exportable; audible confirmation + receipt emitted. | **WF-10.1:** At 00:00 the app auto-locks dictation within 1 s, saves current text, generates the answer sheet, and spoken confirmation occurs within 10 s; no post-submission edit is possible. |
| **S11 — Collection & archive** | R2 / R3 | S10 complete | Proctor verifies receipt/checksum and collects PDF/text; administrator archives or deletes per retention policy. | **WF-11.1:** Exported file checksum matches the stored session hash in 100% of verification tests; deletion removes all answer text, transcripts and audio buffers from the device. |

---

## 3. Functional requirements

| ID | Requirement | Measurable acceptance criteria |
| --- | --- | --- |
| **FR-01** | Question display and audio playback | Questions are shown as text and spoken automatically; repeat, pause, stop and speech-rate adjustment (0.75×–2.0× in ≤ 0.25× steps) are available on every question; playback control response ≤ 1 s. |
| **FR-02** | Question navigation | Next, previous, jump-to-question N, and answered/unanswered status announcement; navigation between any two questions ≤ 2 s; no answer is lost on navigation. |
| **FR-03** | Voice answer capture | Hands-free (VAD) and push-to-talk modes; dictation appends to the selected question only; end-of-speech to committed text ≤ 3 s; a visible and spoken "listening / not listening" indicator is always present. |
| **FR-04** | Voice editing and punctuation | Support spoken punctuation (period, comma, question mark, colon, new line, new paragraph, open/close quotes, parentheses), numbers, and correction commands ("delete last word", "delete last sentence", "replace <old> with <new>", "clear answer" with confirmation); command recognition ≥ 90% in quiet-room test set of ≥ 50 utterances. |
| **FR-05** | Read-back and verification | Read back current answer or entire paper with question numbers; read-back matches stored text character-for-character for the test corpus; candidate can interrupt read-back at any time (barge-in) with ≤ 1 s stop. |
| **FR-06** | Timer and auto-submission | Countdown shown visually (for low-vision users) and announced on request (remaining minutes) and at 10, 5, 2, 1 and 0 minutes remaining; auto-submit at 00:00 with ≤ 1 s lock and ≤ 10 s sheet generation; timer survives app/device restart and offline operation. |
| **FR-07** | Autosave and crash recovery | Save answer state ≤ 5 s after every change and on every question navigation; after forced termination at any point, ≥ 100% of committed text is recovered on relaunch; uncommitted in-flight audio is never saved to disk. |
| **FR-08** | Formatted answer-sheet generation | Export PDF and UTF-8 plain text with question numbering, heading/candidate metadata, one answer block per question, consistent spacing and no duplication/omission; correct ordering in 100% of a 20-question test paper; generation ≤ 10 s. |
| **FR-09** | Answer-sheet export and receipt | Export to local share/invigilator transfer; generate unique session ID, creation timestamp and SHA-256 (or stronger) checksum displayed/spoken for verification; checksum matches in 100% of round-trip tests. |
| **FR-10** | Exam package management (R2/R3) | Import signed package, show title/question count/duration/language(s), verify signature before unlocking; reject tampered/expired packages 100% of the time; no question text is editable by R1 or R2. |
| **FR-11** | Accessibility profile (R4/R1) | Persist speech rate, voice, punctuation verbosity, hands-free vs push-to-talk, contrast/theme, font scale, and screen-reader verbosity; profile loads automatically before the session starts. |
| **FR-12** | Audit log | Record timestamped events (package load, auth, start, navigation, dictation session start/stop, read-back, corrections, autosave failures, pause/resume, force-submit, export, deletion) without recording answer text or raw audio; append-only and exportable. |
| **FR-13** | Error handling and recovery | Microphone loss, low battery, storage full, TTS/STT failure produce spoken + visual error, pause/save state, and a retry path; no silent failure; recovery does not reset the timer. |
| **FR-14** | Localization | Exam language(s), voice prompts and accessibility announcements use the language configured in the exam package; missing language pack blocks start with a clear spoken reason. |

---

## 4. Non-functional requirements

| ID | Category | Requirement & measurable criteria |
| --- | --- | --- |
| **NFR-01** | Performance | Cold start to readiness screen ≤ 10 s on target low-end Android device; TTS first audio ≤ 1 s; dictation commit ≤ 3 s; answer-sheet generation ≤ 10 s for 20 questions. |
| **NFR-02** | Reliability | Continuous 60-minute exam session with ≥ 99.5% of dictated utterances saved (measured over 100 utterances), zero crashes, and 100% answer recovery after 3 forced app kills. |
| **NFR-03** | Offline-first availability | 100% of S4–S10 functionality works with network disabled (airplane mode) for a full 60-minute sitting. |
| **NFR-04** | Battery & resources | ≤ 15% battery drain over a 60-minute dictation-heavy session; idle memory ≤ 250 MB; no background microphone capture outside an active dictation turn. |
| **NFR-05** | Storage | App + offline STT/TTS language pack ≤ 500 MB per language; session data encrypted locally and removable with one admin action (verified by file-system check). |
| **NFR-06** | Usability | A first-time candidate completes a 5-question practice exam without sighted assistance with ≥ 90% task completion in usability testing with ≥ 5 visually impaired participants. |
| **NFR-07** | Portability / maintainability | Requirements and core domain logic independent of UI toolkit; unit tests cover timer, answer formatting, package verification and role checks with ≥ 80% line coverage on those modules. |
| **NFR-08** | Compatibility | Runs on institution-specified Android version(s) (target: Android 10+) with TalkBack and standard Bluetooth/wired headsets; 100% pass on the approved device list. |
| **NFR-09** | Testability | Deterministic test hooks for timer (simulated start/elapsed time), simulated STT/TTS engines, and signed test exam packages; all acceptance criteria above reproducible in automated or scripted tests. |

---

## 5. Accessibility requirements

| ID | Requirement & measurable criteria |
| --- | --- |
| **A11Y-01** | Conform to **WCAG 2.2 Level AA** for all visual UI (non-text contrast ≥ 3:1, normal text contrast ≥ 4.5:1, large text ≥ 3:1); verified by automated audit + manual check with 0 AA violations. |
| **A11Y-02** | Full screen-reader compatibility (TalkBack/VoiceOver): 100% of interactive controls have meaningful labels, roles, states and hints; reading order matches visual order; focus is announced on every screen/question change. |
| **A11Y-03** | Touch targets ≥ 48 × 48 dp with ≥ 8 dp spacing; no functionality requires precision gestures; all core actions also available by voice command. |
| **A11Y-04** | Support system font scaling to **200%** and bold/high-contrast text with no clipped, overlapping or unreachable content (verified at 100%, 150%, 200%). |
| **A11Y-05** | No information conveyed by color, sound or vibration alone; every state (listening, saved, time warning, error, submitted) has both spoken and visual/text representation. |
| **A11Y-06** | Provide non-visual status announcements: current question number, answered/unanswered state, remaining time, save confirmation, and listening state; announcements do not block or cut off dictated speech. |
| **A11Y-07** | Support external keyboard/switch access and braille display output where the platform provides it; all voice commands have a non-voice equivalent (switch/button/keyboard) so a student who cannot speak can still complete the exam. |
| **A11Y-08** | Respect reduced-motion settings; no time-limited modal dialogs shorter than 10 s; all confirmations are reversible or explicitly confirmed. |
| **A11Y-09** | Security and authentication flows contain no visual CAPTCHA, color-only indicators, or sighted-only steps; an R1 candidate can authenticate and submit without sighted help. |

---

## 6. Voice interaction requirements

| ID | Requirement & measurable criteria |
| --- | --- |
| **VI-01** | Two selectable input modes: **hands-free (VAD with configurable silence timeout 1.5–4 s)** and **push-to-talk (hold or toggle)**; mode is spoken and displayed; mode switch requires confirmation when a session is active. |
| **VI-02** | Required command set (case/punctuation-insensitive): "read question", "repeat question", "next question", "previous question", "go to question N", "start answer", "stop listening", "read back answer", "read full paper", "delete last word", "delete last sentence", "replace X with Y", "clear answer", "how much time is left", "submit exam". Command recognition ≥ 95% on a quiet-room test set of ≥ 100 commands. |
| **VI-03** | Spoken punctuation and formatting commands insert exact characters; ≥ 90% accuracy on ≥ 50 test utterances; "period" vs "full stop" variants supported for the configured exam dialect. |
| **VI-04** | STT accuracy ≥ 90% word error-rate-corrected (i.e., ≤ 10% WER) on a quiet-room standard-language test set of ≥ 100 dictated exam sentences, including numbers and subject terms; dictation continues working with background room noise at ≤ 55 dB SPL with ≤ 15% WER. |
| **VI-05** | Clear turn-taking: unmistakable listening cue (tone + spoken/visual indicator), end-of-speech detection ≤ 1.5 s after silence, and no TTS playback while the microphone is capturing (no self-triggering). |
| **VI-06** | Barge-in: candidate can interrupt TTS with a spoken command or button; playback stops within 1 s and the command is processed. |
| **VI-07** | TTS is intelligible and adjustable: 0.75×–2.0× rate, configurable voice, question/answer read-back announced with clear delimiters; 100% of test sentences are read without truncation. |
| **VI-08** | Destructive or irreversible actions ("clear answer", "submit exam", skip-with-empty-answer) require spoken confirmation and can be cancelled by voice; no action is executed on an unconfirmed utterance. |
| **VI-09** | Unknown command or low-confidence transcription (< configured threshold) prompts "Did you say ...? Please repeat" and never silently writes uncertain text; candidate can review via read-back. |
| **VI-10** | Audio is captured only during an active dictation turn; raw audio buffers are discarded immediately after transcription and are never written to persistent storage or logs. |

---

## 7. Offline requirements

| ID | Requirement & measurable criteria |
| --- | --- |
| **OFF-01** | No network connection is required for S1–S10, including authentication, package verification, STT, TTS, timer, autosave, read-back and answer-sheet generation; 100% pass in airplane-mode end-to-end test of a 60-minute exam. |
| **OFF-02** | STT and TTS run fully on-device using preinstalled language models; no cloud speech API calls; verified by network traffic capture showing 0 external requests during a full exam. |
| **OFF-03** | All exam data (questions, answers, audit log, settings) persists in local encrypted storage; no data is transmitted automatically at any point; export occurs only by explicit R2/R3 action. |
| **OFF-04** | Pre-exam readiness check verifies required language packs and free storage; missing pack or < 200 MB free storage blocks start with a spoken explanation. |
| **OFF-05** | Package import and export work via local file/share/USB without internet; signed package verification uses embedded/offline-trusted keys with no online OCSP/CRL dependency. |
| **OFF-06** | Offline state is announced honestly: the app never reports "synced", "saved to server", or a verified receipt that does not exist locally. |
| **OFF-07** | Power loss / forced reboot during an offline exam restores questions, answers, elapsed time and timer expiry state with 100% fidelity (verified in ≥ 3 reboot tests). |

---

## 8. Security and privacy requirements

| ID | Requirement & measurable criteria |
| --- | --- |
| **SEC-01** | Role-based access control enforced on every privileged operation; 100% of unauthorized attempts denied and logged (see UR-1.x). |
| **SEC-02** | Candidate identity is verified by R2 before session start; session is bound to candidate ID, exam ID and start timestamp; 100% of exported answer sheets carry these identifiers. |
| **SEC-03** | Exam packages are cryptographically signed; signature and checksum verified before any question is displayed or spoken; 100% of modified, truncated or expired packages rejected. |
| **SEC-04** | Answer text, questions and audit logs are encrypted at rest (AES-256 or equivalent, keys protected by platform keystore); no plaintext answer text or question text appears in device storage, logs or backups; verified by storage inspection. |
| **SEC-05** | Microphone permission is requested only when needed, revoked/ceased after each dictation turn, and visible via platform mic indicator; zero audio files or audio-derived logs on disk. |
| **SEC-06** | **No keystroke logging, screen recording, background audio recording, telemetry or analytics**; inspection of app dependencies, permissions and file writes finds 0 such components (the Common-Template keylogger must be removed or disabled before any candidate use). |
| **SEC-07** | Exam timer integrity: monotonic clock plus persisted absolute deadline protected against casual rollback; changing device clock forward/backward by ± 1 hour does not extend or shorten the exam by more than ± 5 s over a 60-minute test; lock at 00:00 cannot be bypassed by restarting the app. |
| **SEC-08** | Kiosk/lockdown mode during an active session: candidate cannot exit to other apps, open notifications, or access question/answer files by voice, gesture or screen reader; 100% of escape attempts in the approved-device test are blocked (staff break-glass requires R2 authentication and is logged). |
| **SEC-09** | Audit events are append-only, timestamped, and exclude answer content and raw audio; tampering with the local audit file is detectable via checksum. |
| **SEC-10** | Answer-sheet integrity: SHA-256 (or stronger) checksum of the final answer sheet stored with the session and shown/spoken to R2 on collection; 100% match on export verification. |
| **SEC-11** | Data minimization and retention: store only candidate ID, exam ID, answers, timestamps, accessibility settings and audit events; R3 can delete a session and all derived files, and verification finds 0 residual answer text; no PII beyond what the institution requires. |
| **SEC-12** | If a future network sync is introduced, it SHALL use TLS 1.3 with certificate validation, authenticated staff accounts and encryption before upload; offline core functionality must not depend on it. |
| **SEC-13** | Privacy compliance: support institution policies (e.g., GDPR/FERPA/DPDP as applicable) including data-deletion requests and disclosure of what is stored; no third-party SDK with access to microphone, keystrokes or answer content. |
| **SEC-14** | Error messages and audit logs never leak answer text, question text or candidate PII to unauthorized roles or system logs. |

---

## 9. Acceptance criteria verification summary

| Area | Primary criteria | Verification method |
| --- | --- | --- |
| Roles & workflow | UR-1.1–1.3, WF-1.1–11.1 | Role-permission matrix test; end-to-end 20-question scripted exam with R1/R2/R3 |
| Dictation & voice | FR-03–05, VI-01–10 | ≥ 100-command and ≥ 100-sentence quiet-room test set; 55 dB noise test; barge-in and confirmation tests |
| Timer & recovery | FR-06–07, SEC-07, OFF-07 | 60-minute simulated timer, clock-change test, 3 forced kills/reboots |
| Answer sheet | FR-08–09, WF-9.1–11.1 | 20-question ordering/format check, PDF + text diff, SHA-256 round-trip |
| Accessibility | A11Y-01–09 | WCAG 2.2 AA audit, TalkBack pass, 200% zoom, ≥ 5 visually impaired participant usability test |
| Offline | OFF-01–07 | Airplane-mode full sitting, 0 external requests via network capture |
| Security/privacy | SEC-01–14 | Package tampering tests, storage/file inspection, dependency/permission audit, kiosk escape tests |

**Definition of Done for a release:** all UR, WF, FR, NFR, A11Y, VI, OFF and SEC criteria pass in the verification methods above; no criteria may be waived without documented approval from R3 and the accessibility officer (R4).

---

## 10. Open questions and out of scope

**Open questions (require stakeholder decision before implementation):**
1. Target languages/dialects and offline STT/TTS engine (determines language-pack size and WER targets).
2. Supported exam question types (essay only vs. MCQ, math/equations, diagrams, code) and answer-sheet template per institution.
3. Whether pause/resume is permitted during an exam and under what invigilator-controlled conditions.
4. How signed exam packages and staff keys are distributed offline, and the approved device/OS list.
5. Whether printed output must be produced on-device (Bluetooth printer) or exported for external printing.
6. Approved data-retention period and legal jurisdiction(s) for compliance.

**Out of scope:** grading/auto-evaluation, question-bank authoring UI for R1, multi-candidate shared devices, online proctoring, cloud sync, and live human scribe substitution (support role R4 is setup-only).
