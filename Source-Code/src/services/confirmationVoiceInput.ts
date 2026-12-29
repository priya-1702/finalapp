import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { parseConfirmationCommand } from './voiceConfirmation';
import type { VoiceConfirmationCommand } from './voiceConfirmation';
import type { VoiceEngineErrorCode } from './voiceMessages';
import { mapRecognitionError } from './welcomeVoiceInput';

export interface ConfirmationVoiceInputCallbacks {
  onListening: () => void;
  onCommand: (command: VoiceConfirmationCommand, transcript: string) => void;
  onError: (code: VoiceEngineErrorCode) => void;
  onEnd: () => void;
}

export function isConfirmationVoiceInputSupported(): boolean {
  if (Platform.OS === 'android' || Platform.OS === 'web') return true;
  return ExpoSpeechRecognitionModule.isRecognitionAvailable();
}

/**
 * Listens for one spoken confirmation command (yes/no/repeat/cancel/continue/go back).
 * Uses on-device recognition on Android.
 */
export function startConfirmationVoiceInput(
  language: string,
  callbacks: ConfirmationVoiceInputCallbacks,
): () => void {
  if (!isConfirmationVoiceInputSupported()) {
    callbacks.onError('recognition-unavailable');
    return () => undefined;
  }

  let active = true;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    callbacks.onEnd();
  };

  const resultSubscription = ExpoSpeechRecognitionModule.addListener('result', (event) => {
    if (!active || !event.isFinal) return;
    const transcript = event.results
      .map((result) => result.transcript)
      .join(' ')
      .trim();
    if (transcript.length === 0) {
      callbacks.onError('no-speech');
      return;
    }
    active = false;
    callbacks.onCommand(parseConfirmationCommand(transcript), transcript);
  });

  const errorSubscription = ExpoSpeechRecognitionModule.addListener('error', (event) => {
    if (!active) return;
    active = false;
    callbacks.onError(mapRecognitionError(event.error));
  });

  const endSubscription = ExpoSpeechRecognitionModule.addListener('end', finish);

  const cleanup = () => {
    active = false;
    resultSubscription.remove();
    errorSubscription.remove();
    endSubscription.remove();
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // Recognition may already be inactive.
    }
  };

  void (async () => {
    try {
      const permission = await ExpoSpeechRecognitionModule.getPermissionsAsync();
      const granted =
        permission.granted ||
        (await ExpoSpeechRecognitionModule.requestPermissionsAsync()).granted;
      if (!granted) {
        active = false;
        callbacks.onError('permission-denied');
        finish();
        return;
      }
      if (!active) return;
      callbacks.onListening();
      ExpoSpeechRecognitionModule.start({
        lang: language,
        interimResults: false,
        maxAlternatives: 3,
        requiresOnDeviceRecognition: Platform.OS === 'android',
        contextualStrings: [
          'yes',
          'no',
          'repeat',
          'cancel',
          'continue',
          'go back',
          'correct',
          'wrong',
        ],
      });
    } catch {
      if (active) {
        active = false;
        callbacks.onError('recognition-unavailable');
        finish();
      }
    }
  })();

  return () => {
    cleanup();
    finish();
  };
}