import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { VoiceEngineErrorCode } from './voiceMessages';
import { mapRecognitionError } from './welcomeVoiceInput';

export interface NameCaptureCallbacks {
  onListening: () => void;
  onTranscript: (transcript: string) => void;
  onError: (code: VoiceEngineErrorCode) => void;
  onEnd: () => void;
}

/**
 * Name capture is supported on Android (on-device STT) and on web browsers that
 * expose the Web Speech API. iOS requires a development build for the plugin.
 */
export function isRegistrationVoiceSupported(): boolean {
  if (Platform.OS === 'android' || Platform.OS === 'web') return true;
  return ExpoSpeechRecognitionModule.isRecognitionAvailable();
}

/** Captures a single spoken full name using on-device recognition when available. */
export function startNameCapture(language: string, callbacks: NameCaptureCallbacks): () => void {
  if (!isRegistrationVoiceSupported()) {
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
    active = false;
    if (transcript.length === 0) {
      callbacks.onError('no-speech');
      return;
    }
    callbacks.onTranscript(transcript);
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
        // Offline on-device recognition is required on Android (OFF-02). Web uses
        // the browser's speech engine because on-device mode is Android-specific.
        requiresOnDeviceRecognition: Platform.OS === 'android',
        contextualStrings: [],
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
