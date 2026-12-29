import {
  REGISTRATION_NAME_PROMPT,
  parseYesNoCommand,
  registrationConfirmPrompt,
} from '../registrationScript';
import { isPlausibleName, normalizeSpokenName, validateSpokenName } from '../nameUtils';

describe('normalizeSpokenName', () => {
  it('trims, collapses spaces and title-cases names', () => {
    expect(normalizeSpokenName('  priya   sharma  ')).toBe('Priya Sharma');
  });

  it('removes common spoken prefixes', () => {
    expect(normalizeSpokenName('my name is anita kumar')).toBe('Anita Kumar');
    expect(normalizeSpokenName("I'm john doe")).toBe('John Doe');
  });

  it('strips punctuation from STT transcripts', () => {
    expect(normalizeSpokenName('Rahul, Singh.')).toBe('Rahul Singh');
  });
});

describe('validateSpokenName', () => {
  it('rejects empty input', () => {
    expect(validateSpokenName('   ')).toEqual({ name: null, reason: 'empty' });
  });

  it('rejects unclear or invalid names', () => {
    expect(validateSpokenName('a')).toEqual({ name: null, reason: 'unclear' });
    expect(validateSpokenName('12345')).toEqual({ name: null, reason: 'unclear' });
  });

  it('accepts plausible spoken names', () => {
    expect(validateSpokenName('sita devi')).toEqual({ name: 'Sita Devi', reason: null });
  });

  it('isPlausibleName enforces minimum signal', () => {
    expect(isPlausibleName('Li')).toBe(true);
    expect(isPlausibleName('')).toBe(false);
  });
});

describe('registration prompts and confirmation parsing', () => {
  it('asks for the student name', () => {
    expect(REGISTRATION_NAME_PROMPT).toMatch(/What is your name\?/);
  });

  it('reads back the recognized name and asks for confirmation', () => {
    expect(registrationConfirmPrompt('Priya Sharma')).toBe(
      'I heard Priya Sharma. Is your name correct? Say yes or no.',
    );
  });

  it('accepts yes/no voice responses', () => {
    expect(parseYesNoCommand('yes')).toBe('yes');
    expect(parseYesNoCommand('correct')).toBe('yes');
    expect(parseYesNoCommand('no')).toBe('no');
    expect(parseYesNoCommand('not correct')).toBe('no');
    expect(parseYesNoCommand('wrong')).toBe('no');
  });

  it('treats unknown confirmation responses as unknown', () => {
    expect(parseYesNoCommand('maybe')).toBe('unknown');
    expect(parseYesNoCommand('')).toBe('unknown');
  });
});
