import {
  CONFIRMATION_UNCLEAR_PROMPT,
  confirmationPromptForContext,
  createAnswerSubmissionConfirmation,
  createExamCompletionConfirmation,
  createExamSetupConfirmation,
  createStudentDetailsConfirmation,
  createVoiceConfirmationController,
  parseConfirmationCommand,
} from '../voiceConfirmation';

describe('parseConfirmationCommand', () => {
  it('recognizes supported spoken commands', () => {
    expect(parseConfirmationCommand('yes')).toBe('yes');
    expect(parseConfirmationCommand('no')).toBe('no');
    expect(parseConfirmationCommand('please repeat that')).toBe('repeat');
    expect(parseConfirmationCommand('cancel')).toBe('cancel');
    expect(parseConfirmationCommand('continue')).toBe('continue');
    expect(parseConfirmationCommand('go back')).toBe('goBack');
  });

  it('treats unknown or empty responses as unknown', () => {
    expect(parseConfirmationCommand('')).toBe('unknown');
    expect(parseConfirmationCommand('maybe later')).toBe('unknown');
  });

  it('prefers safety-sensitive commands over affirmative words', () => {
    expect(parseConfirmationCommand('no continue')).toBe('no');
    expect(parseConfirmationCommand('cancel yes')).toBe('cancel');
    expect(parseConfirmationCommand('go back yes')).toBe('goBack');
  });
});

describe('createVoiceConfirmationController', () => {
  it('speaks prompt, handles confirmation, and runs action once', async () => {
    const spoken: string[] = [];
    let runs = 0;
    const controller = createVoiceConfirmationController({
      speak: async (message) => {
        spoken.push(message);
      },
    });

    await controller.start({
      context: 'generic',
      prompt: 'Delete this item? Say yes or no.',
      actions: {
        yes: { command: 'yes', feedback: 'Deleted.', run: async () => { runs += 1; } },
        no: { command: 'no', feedback: 'Not deleted.' },
      },
    });
    const result = await controller.handleTranscript('yes');

    expect(result).toEqual({ command: 'yes', handled: true, repeated: false, unsupported: false });
    expect(runs).toBe(1);
    expect(spoken).toEqual(['Delete this item? Say yes or no.', 'Deleted.']);
  });

  it('repeats the question for unclear responses', async () => {
    const spoken: string[] = [];
    const controller = createVoiceConfirmationController({ speak: async (m) => { spoken.push(m); } });
    await controller.start({
      context: 'generic',
      prompt: 'Are you ready? Say yes or no.',
      actions: { yes: { command: 'yes', feedback: 'Ready.' } },
    });

    const result = await controller.handleTranscript('hmm');

    expect(result.handled).toBe(false);
    expect(result.repeated).toBe(true);
    expect(spoken[1]).toContain(CONFIRMATION_UNCLEAR_PROMPT);
    expect(spoken[1]).toContain('Are you ready? Say yes or no.');
  });

  it('repeats when command is recognized but unsupported for this prompt', async () => {
    const spoken: string[] = [];
    const controller = createVoiceConfirmationController({ speak: async (m) => { spoken.push(m); } });
    await controller.start({
      context: 'generic',
      prompt: 'Submit answer? Say yes or no.',
      actions: { yes: { command: 'yes', feedback: 'Submitted.' }, no: { command: 'no', feedback: 'Not submitted.' } },
    });

    const result = await controller.handleCommand('continue');
    expect(result.unsupported).toBe(true);
    expect(result.repeated).toBe(true);
    expect(spoken[1]).toContain('Submit answer? Say yes or no.');
  });

  it('handles repeat command with spoken prompt', async () => {
    const spoken: string[] = [];
    const controller = createVoiceConfirmationController({ speak: async (m) => { spoken.push(m); } });
    await controller.start({
      context: 'generic',
      prompt: 'Confirm name? Say yes or no.',
      actions: { yes: { command: 'yes', feedback: 'Confirmed.' } },
    });

    const result = await controller.handleCommand('repeat');
    expect(result).toEqual({ command: 'repeat', handled: true, repeated: true, unsupported: false });
    expect(spoken).toEqual(['Confirm name? Say yes or no.', 'Confirm name? Say yes or no.']);
  });

  it('prevents duplicate actions while action is in flight', async () => {
    let runs = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const controller = createVoiceConfirmationController({ speak: async () => undefined });
    await controller.start({
      context: 'generic',
      prompt: 'Submit? Say yes or no.',
      actions: {
        yes: {
          command: 'yes',
          feedback: 'Submitting.',
          run: async () => {
            runs += 1;
            await gate;
          },
        },
      },
    });

    const first = controller.handleCommand('yes');
    const second = await controller.handleCommand('yes');
    release();
    await first;

    expect(second.handled).toBe(false);
    expect(runs).toBe(1);
  });
});

describe('confirmation request builders', () => {
  it('builds student details confirmation', () => {
    const request = createStudentDetailsConfirmation({
      name: 'Priya Sharma',
      onConfirm: () => undefined,
      onChange: () => undefined,
      onCancel: () => undefined,
    });
    expect(request.context).toBe('studentDetails');
    expect(request.prompt).toBe(confirmationPromptForContext('studentDetails', 'I heard Priya Sharma.'));
    expect(Object.keys(request.actions).sort()).toEqual(['cancel', 'goBack', 'no', 'repeat', 'yes']);
  });

  it('builds exam setup confirmation', () => {
    const request = createExamSetupConfirmation({
      summary: 'Math exam. 10 questions.',
      onContinue: () => undefined,
      onGoBack: () => undefined,
      onCancel: () => undefined,
    });
    expect(request.context).toBe('examSetup');
    expect(request.actions.continue).toBeDefined();
    expect(request.actions.goBack).toBeDefined();
  });

  it('builds answer submission confirmation', () => {
    const request = createAnswerSubmissionConfirmation({
      summary: 'Your answer is recorded.',
      onSubmit: () => undefined,
      onEdit: () => undefined,
      onCancel: () => undefined,
    });
    expect(request.context).toBe('answerSubmission');
    expect(request.actions.yes?.feedback).toMatch(/Submitting/);
  });

  it('builds exam completion confirmation', () => {
    const request = createExamCompletionConfirmation({
      summary: 'You have answered 10 of 10 questions.',
      onComplete: () => undefined,
      onGoBack: () => undefined,
      onCancel: () => undefined,
    });
    expect(request.context).toBe('examCompletion');
    expect(request.actions.no?.feedback).toMatch(/continue with the exam/);
  });
});