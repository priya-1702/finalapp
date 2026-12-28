import {
  WELCOME_GREETING,
  WELCOME_SPEECH_LINES,
  parseWelcomeCommand,
} from '../welcomeScript';

describe('welcome script', () => {
  it('starts with the exact required greeting', () => {
    expect(WELCOME_SPEECH_LINES[0]).toBe('Welcome to ExamScribe.');
    expect(WELCOME_GREETING).toBe('Welcome to ExamScribe.');
  });

  it('introduces the purpose, voice interaction and readiness question', () => {
    expect(WELCOME_SPEECH_LINES).toHaveLength(4);
    expect(WELCOME_SPEECH_LINES[1]).toMatch(/offline voice examination assistant/i);
    expect(WELCOME_SPEECH_LINES[2]).toMatch(/voice|buttons|repeat|read back/i);
    expect(WELCOME_SPEECH_LINES[3]).toMatch(/Are you ready to begin/i);
  });
});

describe('parseWelcomeCommand', () => {
  it.each(['yes', 'Yes!', 'yeah', 'ready', "I'm ready", 'begin', 'start', "let's begin"])(
    'recognizes "%s" as ready',
    (transcript) => {
      expect(parseWelcomeCommand(transcript)).toBe('ready');
    },
  );

  it.each(['repeat', 'Please repeat that', 'again', 'help', 'instructions'])(
    'recognizes "%s" as repeat',
    (transcript) => {
      expect(parseWelcomeCommand(transcript)).toBe('repeat');
    },
  );

  it.each(['', 'yesterday', 'hello', 'maybe'])('treats "%s" as unknown', (transcript) => {
    expect(parseWelcomeCommand(transcript)).toBe('unknown');
  });
});
