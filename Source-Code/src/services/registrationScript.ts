import { parseWelcomeCommand } from './welcomeScript';

export type RegistrationStep = 'askName' | 'confirmName' | 'ready';

export const REGISTRATION_NAME_PROMPT =
  'What is your name? Press the speak button, then say your full name.';

export const REGISTRATION_NAME_REPROMPT =
  'I did not catch your name. Please speak your full name clearly.';

export const REGISTRATION_NAME_UNCLEAR =
  'That name did not sound clear. Please say your full name again.';

export const REGISTRATION_NAME_NO_SPEECH =
  'I did not hear a name. Please press the speak button, then say your full name.';

export function registrationConfirmPrompt(name: string): string {
  return `I heard ${name}. Is your name correct? Say yes or no.`;
}

export const REGISTRATION_CONFIRMED = 'Thank you. Your name is saved on this device.';

export const REGISTRATION_RETRY_NAME =
  'Okay. Let us try again. What is your name? Please speak your full name.';

export const REGISTRATION_CONFIRM_UNRECOGNIZED =
  'I did not understand. Please say yes if your name is correct, or say no to say it again.';

export type YesNoCommand = 'yes' | 'no' | 'unknown';

export function parseYesNoCommand(transcript: string): YesNoCommand {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return 'unknown';
  if (/\b(no|nope|nah|incorrect|wrong|not correct|not right|change it)\b/i.test(normalized)) {
    return 'no';
  }
  if (parseWelcomeCommand(normalized) === 'ready' || /\b(correct|right)\b/i.test(normalized)) {
    return 'yes';
  }
  return 'unknown';
}
