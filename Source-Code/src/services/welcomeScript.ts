/** Spoken welcome script and deterministic welcome-command grammar (NFR-09). */

export const WELCOME_GREETING = 'Welcome to ExamScribe.';

export const WELCOME_SPEECH_LINES: readonly string[] = [
  WELCOME_GREETING,
  'ExamScribe is an offline voice examination assistant for visually impaired students. It reads questions aloud, records your spoken answers, and lets you review your work without an internet connection.',
  'You can use your voice or large on-screen buttons. Press the Speak button and say yes to begin, or say repeat to hear these instructions again. During an exam, you will be able to repeat a question, read back your answer, pause, or move to the next question. I will announce every step and confirm what I hear.',
  'Are you ready to begin? Press the Speak button and say yes, or press the Begin button.',
];

export const WELCOME_REPEAT_LINE = 'Repeating the welcome instructions.';

export const WELCOME_READY_LINE =
  'Yes. You are ready to begin. The examination steps will start next.';

export const WELCOME_UNRECOGNIZED_LINE =
  'I did not understand your response. Say yes to begin, say repeat to hear the welcome again, or press a button on the screen.';

export type WelcomeCommand = 'ready' | 'repeat' | 'unknown';

const READY_PATTERN =
  /\b(yes|yeah|yep|yup|ready|begin|start|let'?s\s+(begin|start)|i\s+am\s+ready|i'?m\s+ready)\b/i;
const REPEAT_PATTERN =
  /\b(repeat|again|help|instructions|say\s+that\s+again|read\s+it\s+again)\b/i;

/** Recognizes short spoken welcome responses; ignores incidental words. */
export function parseWelcomeCommand(transcript: string): WelcomeCommand {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return 'unknown';
  if (REPEAT_PATTERN.test(normalized)) return 'repeat';
  if (READY_PATTERN.test(normalized)) return 'ready';
  return 'unknown';
}
