export type VoiceConfirmationCommand =
  | 'yes'
  | 'no'
  | 'repeat'
  | 'cancel'
  | 'continue'
  | 'goBack'
  | 'unknown';

const YES_PATTERN = /\b(yes|yeah|yep|yup|confirm|confirmed|correct|right|sure|okay|ok)\b/i;
const NO_PATTERN = /\b(no|nope|nah|incorrect|wrong|not correct|not right|change it)\b/i;
const REPEAT_PATTERN = /\b(repeat|again|say that again|read it again|come again|pardon)\b/i;
const CANCEL_PATTERN = /\b(cancel|stop|never mind|nevermind|abort|quit)\b/i;
const CONTINUE_PATTERN = /\b(continue|next|proceed|go ahead|move on|resume)\b/i;
const GO_BACK_PATTERN = /\b(go back|back|previous|return|undo)\b/i;

/** Deterministic spoken confirmation grammar (NFR-09). */
export function parseConfirmationCommand(transcript: string): VoiceConfirmationCommand {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return 'unknown';

  // Safety-sensitive checks first to prevent accidental confirmations.
  if (CANCEL_PATTERN.test(normalized)) return 'cancel';
  if (GO_BACK_PATTERN.test(normalized)) return 'goBack';
  if (NO_PATTERN.test(normalized)) return 'no';
  if (REPEAT_PATTERN.test(normalized)) return 'repeat';
  if (CONTINUE_PATTERN.test(normalized)) return 'continue';
  if (YES_PATTERN.test(normalized)) return 'yes';
  return 'unknown';
}

export type ConfirmationContext =
  | 'studentDetails'
  | 'examSetup'
  | 'answerSubmission'
  | 'examCompletion'
  | 'generic';

export interface ConfirmationAction {
  command: Exclude<VoiceConfirmationCommand, 'unknown'>;
  /** Spoken before running the action. Leave empty when run() handles speech. */
  feedback: string;
  run?: () => Promise<void> | void;
}

export interface ConfirmationRequest {
  context: ConfirmationContext;
  /** Spoken and shown to the user. */
  prompt: string;
  /** Optional extra context spoken when repeating. */
  repeatContext?: string;
  /** Spoken when response is unclear or unsupported. */
  unclearPrompt?: string;
  actions: Partial<Record<Exclude<VoiceConfirmationCommand, 'unknown'>, ConfirmationAction>>;
}

export interface ConfirmationResolution {
  command: VoiceConfirmationCommand;
  handled: boolean;
  repeated: boolean;
  unsupported: boolean;
}

export interface ConfirmationState {
  active: boolean;
  busy: boolean;
  context: ConfirmationContext | null;
  prompt: string | null;
  attempts: number;
}

export interface VoiceConfirmationController {
  getState(): ConfirmationState;
  start(request: ConfirmationRequest): Promise<void>;
  repeat(): Promise<void>;
  handleTranscript(transcript: string): Promise<ConfirmationResolution>;
  handleCommand(command: VoiceConfirmationCommand): Promise<ConfirmationResolution>;
  cancelActive(feedback?: string): Promise<void>;
  reset(): void;
}

export interface VoiceConfirmationDeps {
  speak: (message: string) => Promise<unknown> | unknown;
  onPrompt?: (message: string) => void;
}

export const CONFIRMATION_UNCLEAR_PROMPT =
  'I did not understand. Please say yes, no, repeat, cancel, continue, or go back.';

export function confirmationPromptForContext(
  context: ConfirmationContext,
  subject: string,
): string {
  switch (context) {
    case 'studentDetails':
      return `${subject} Is that correct? Say yes to confirm, no to change it, repeat to hear it again, or cancel to stop.`;
    case 'examSetup':
      return `${subject} Say continue to proceed, go back to change it, repeat to hear it again, or cancel to stop.`;
    case 'answerSubmission':
      return `${subject} Say yes to submit this answer, no to keep working, repeat to hear it again, or cancel to stop.`;
    case 'examCompletion':
      return `${subject} Say yes to finish the exam, no to go back, repeat to hear it again, or cancel to stop.`;
    default:
      return `${subject} Say yes to confirm, no to decline, repeat to hear it again, or cancel to stop.`;
  }
}

export interface StudentDetailsConfirmationOptions {
  name: string;
  onConfirm: () => Promise<void> | void;
  onChange: () => Promise<void> | void;
  onCancel: () => Promise<void> | void;
}

export function createStudentDetailsConfirmation(
  options: StudentDetailsConfirmationOptions,
): ConfirmationRequest {
  const prompt = confirmationPromptForContext('studentDetails', `I heard ${options.name}.`);
  return {
    context: 'studentDetails',
    prompt,
    unclearPrompt: 'I did not understand. Please say yes, no, repeat, or cancel.',
    actions: {
      yes: { command: 'yes', feedback: 'Confirmed.', run: options.onConfirm },
      no: { command: 'no', feedback: 'Okay. You can say your name again.', run: options.onChange },
      goBack: { command: 'goBack', feedback: 'Going back.', run: options.onChange },
      repeat: { command: 'repeat', feedback: '' },
      cancel: { command: 'cancel', feedback: 'Cancelled.', run: options.onCancel },
    },
  };
}

export interface ExamSetupConfirmationOptions {
  summary: string;
  onContinue: () => Promise<void> | void;
  onGoBack: () => Promise<void> | void;
  onCancel: () => Promise<void> | void;
}

export function createExamSetupConfirmation(
  options: ExamSetupConfirmationOptions,
): ConfirmationRequest {
  return {
    context: 'examSetup',
    prompt: confirmationPromptForContext('examSetup', options.summary),
    unclearPrompt: 'I did not understand. Please say continue, go back, repeat, or cancel.',
    actions: {
      continue: { command: 'continue', feedback: 'Continuing.', run: options.onContinue },
      yes: { command: 'yes', feedback: 'Continuing.', run: options.onContinue },
      goBack: { command: 'goBack', feedback: 'Going back.', run: options.onGoBack },
      no: { command: 'no', feedback: 'Going back.', run: options.onGoBack },
      repeat: { command: 'repeat', feedback: '' },
      cancel: { command: 'cancel', feedback: 'Exam setup cancelled.', run: options.onCancel },
    },
  };
}

export interface AnswerSubmissionConfirmationOptions {
  summary: string;
  onSubmit: () => Promise<void> | void;
  onEdit: () => Promise<void> | void;
  onCancel: () => Promise<void> | void;
}

export function createAnswerSubmissionConfirmation(
  options: AnswerSubmissionConfirmationOptions,
): ConfirmationRequest {
  return {
    context: 'answerSubmission',
    prompt: confirmationPromptForContext('answerSubmission', options.summary),
    unclearPrompt: 'I did not understand. Please say yes to submit, no to keep working, repeat, or cancel.',
    actions: {
      yes: { command: 'yes', feedback: 'Submitting your answer.', run: options.onSubmit },
      continue: { command: 'continue', feedback: 'Submitting your answer.', run: options.onSubmit },
      no: { command: 'no', feedback: 'Okay. You can keep working on your answer.', run: options.onEdit },
      goBack: { command: 'goBack', feedback: 'Okay. Going back to your answer.', run: options.onEdit },
      repeat: { command: 'repeat', feedback: '' },
      cancel: { command: 'cancel', feedback: 'Submission cancelled.', run: options.onCancel },
    },
  };
}

export interface ExamCompletionConfirmationOptions {
  summary: string;
  onComplete: () => Promise<void> | void;
  onGoBack: () => Promise<void> | void;
  onCancel: () => Promise<void> | void;
}

export function createExamCompletionConfirmation(
  options: ExamCompletionConfirmationOptions,
): ConfirmationRequest {
  return {
    context: 'examCompletion',
    prompt: confirmationPromptForContext('examCompletion', options.summary),
    unclearPrompt: 'I did not understand. Please say yes to finish, no to go back, repeat, or cancel.',
    actions: {
      yes: { command: 'yes', feedback: 'Finishing the exam.', run: options.onComplete },
      continue: { command: 'continue', feedback: 'Finishing the exam.', run: options.onComplete },
      no: { command: 'no', feedback: 'Okay. You can continue with the exam.', run: options.onGoBack },
      goBack: { command: 'goBack', feedback: 'Okay. Going back.', run: options.onGoBack },
      repeat: { command: 'repeat', feedback: '' },
      cancel: { command: 'cancel', feedback: 'Exam completion cancelled.', run: options.onCancel },
    },
  };
}

/**
 * Reusable voice confirmation controller.
 * - Speaks every prompt and action feedback.
 * - Repeats the active question when the response is unclear/unsupported.
 * - Prevents duplicate actions while a confirmation action is in flight.
 * - Requires an explicit supported command; unknown input never triggers actions.
 */
export function createVoiceConfirmationController(
  deps: VoiceConfirmationDeps,
): VoiceConfirmationController {
  let request: ConfirmationRequest | null = null;
  let busy = false;
  let attempts = 0;
  let opId = 0;

  const speakPrompt = async (message: string) => {
    deps.onPrompt?.(message);
    await deps.speak(message);
  };

  const currentPrompt = () => request?.prompt ?? '';

  return {
    getState() {
      return {
        active: request !== null,
        busy,
        context: request?.context ?? null,
        prompt: request?.prompt ?? null,
        attempts,
      };
    },

    async start(next) {
      opId += 1;
      request = next;
      busy = false;
      attempts = 0;
      await speakPrompt(next.prompt);
    },

    async repeat() {
      if (!request || busy) return;
      const message = request.repeatContext
        ? `${request.repeatContext} ${request.prompt}`
        : request.prompt;
      await speakPrompt(message);
    },

    async handleTranscript(transcript) {
      return this.handleCommand(parseConfirmationCommand(transcript));
    },

    async handleCommand(command) {
      if (!request) return { command, handled: false, repeated: false, unsupported: false };
      if (busy) return { command, handled: false, repeated: false, unsupported: false };

      if (command === 'unknown') {
        attempts += 1;
        const unclear = request.unclearPrompt ?? CONFIRMATION_UNCLEAR_PROMPT;
        await speakPrompt(`${unclear} ${currentPrompt()}`.trim());
        return { command, handled: false, repeated: true, unsupported: false };
      }

      if (command === 'repeat') {
        const message = request.repeatContext
          ? `${request.repeatContext} ${request.prompt}`
          : request.prompt;
        await speakPrompt(message);
        return { command, handled: true, repeated: true, unsupported: false };
      }

      const action = request.actions[command];
      if (!action) {
        attempts += 1;
        const unclear = request.unclearPrompt ?? CONFIRMATION_UNCLEAR_PROMPT;
        await speakPrompt(`${unclear} ${currentPrompt()}`.trim());
        return { command, handled: false, repeated: true, unsupported: true };
      }

      const myOp = ++opId;
      busy = true;
      const activeRequest = request;
      try {
        if (action.feedback.trim().length > 0) {
          await speakPrompt(action.feedback);
        }
        if (myOp !== opId) {
          return { command, handled: false, repeated: false, unsupported: false };
        }
        // Clear before run so actions may start the next confirmation safely.
        if (request === activeRequest) {
          request = null;
        }
        await action.run?.();
        return { command, handled: true, repeated: false, unsupported: false };
      } finally {
        if (myOp === opId) {
          busy = false;
        }
      }
    },

    async cancelActive(feedback = 'Cancelled.') {
      if (!request) return;
      opId += 1;
      request = null;
      busy = false;
      attempts = 0;
      await speakPrompt(feedback);
    },

    reset() {
      opId += 1;
      request = null;
      busy = false;
      attempts = 0;
    },
  };
}
