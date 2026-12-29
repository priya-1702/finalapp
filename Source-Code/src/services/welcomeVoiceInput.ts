import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { ExpoSpeechRecognitionErrorCode } from 'expo-speech-recognition';
import type { VoiceEngineErrorCode } from './voiceMessages';
import { parseWelcomeCommand } from './welcomeScript';
import type { WelcomeCommand } from './welcomeScript';

export interface WelcomeVoiceInputCallbacks {
  onListening: () => void;
  onCommand: (command: WelcomeCommand, transcript: string) => void;
  onError: (code: VoiceEngineErrorCode) => void;
  onEnd: () => void;
}

/** Offline on-device STT is only wired for Android in this welcome step (OFF-02). */
export function isWelcomeVoiceInputSupported(): boolean {
  if (Platform.OS === 'android' || Platform.OS === 'web') return true;
  return ExpoSpeechRecognitionModule.isRecognitionAvailable();
}

export function mapRecognitionError(code: ExpoSpeechRecognitionErrorCode): VoiceEngineErrorCode {
  if (code === 'not-allowed') return 'permission-denied';
  if (code === 'no-speech' || code === 'speech-timeout') return 'no-speech';
  return 'recognition-unavailable';
}

/** Starts a single-utterance welcome response listener; returns a cleanup function. */
export function startWelcomeVoiceInput(
  language: string,
  callbacks: WelcomeVoiceInputCallbacks,
): () => void {
  if (!isWelcomeVoiceInputSupported()) {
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
    const transcript = event.results[0]?.transcript ?? '';
    if (transcript.trim().length === 0) {
      callbacks.onError('no-speech');
      return;
    }
    active = false;
    callbacks.onCommand(parseWelcomeCommand(transcript), transcript);
  });

  const errorSubscription = ExpoSpeechRecognitionModule.addListener('error', (event) => {
    if (!active) return;
    active = false;
    callbacks.onError(mapRecognitionError(event.error));
  });

  const endSubscription = ExpoSpeechRecognitionModule.addListener('end', () => {
    finish();
  });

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
        // Offline on-device recognition is required on Android (OFF-02). Web uses
        // the browser speech engine because on-device mode is Android-specific.
        requiresOnDeviceRecognition: Platform.OS === 'android',
        contextualStrings: ['yes', 'ready', 'begin', 'repeat', 'help', 'no', 'correct', 'wrong'],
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
