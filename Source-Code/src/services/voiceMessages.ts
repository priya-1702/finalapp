/** Spoken status and error messages for the ExamScribe voice engine. */

export type VoiceEngineErrorCode =
  | 'voices-unavailable'
  | 'speak-failed'
  | 'speak-timeout'
  | 'permission-denied'
  | 'recognition-unavailable'
  | 'no-speech';

export const VOICE_STATUS = {
  initializing: 'Initializing voice engine. Please wait.',
  ready: 'Voice engine ready.',
  listening: 'Listening for your response.',
  stopped: 'Voice stopped.',
} as const;

const ERROR_MESSAGES: Record<VoiceEngineErrorCode, string> = {
  'voices-unavailable':
    'I could not find a speech voice on this device. Please check text-to-speech settings, then try again.',
  'speak-failed':
    'I could not play the welcome message. Please check your speaker volume, then try again.',
  'speak-timeout':
    'Speech playback stopped unexpectedly. Please try again.',
  'permission-denied':
    'Microphone permission was not granted. You can still use the on-screen buttons.',
  'recognition-unavailable':
    'Voice responses are not available on this device. Please use the on-screen buttons.',
  'no-speech':
    'I did not hear you. Please speak again, or press a button on the screen.',
};

export function voiceErrorMessage(code: VoiceEngineErrorCode): string {
  return ERROR_MESSAGES[code];
}
