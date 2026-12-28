import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  AccessibleButton,
  AccessibleText,
  Badge,
  Card,
  ListeningIndicator,
  MicrophoneIndicator,
  ScreenContainer,
  SectionHeader,
  SegmentedControl,
  StatusBanner,
  ToggleRow,
} from '@/src/components';
import type { ListeningState, MicrophoneState } from '@/src/components';
import { config } from '@/src/config/env';
import {
  VOICE_STATUS,
  VoiceEngine,
  startWelcomeVoiceInput,
  voiceErrorMessage,
} from '@/src/services';
import type { VoiceEngineErrorCode, VoiceEngineStatus } from '@/src/services';
import {
  WELCOME_READY_LINE,
  WELCOME_REPEAT_LINE,
  WELCOME_SPEECH_LINES,
  WELCOME_UNRECOGNIZED_LINE,
} from '@/src/services';
import { useTheme } from '@/src/theme';
import type { ThemePreference } from '@/src/theme';

/**
 * Spoken welcome experience. All steps are announced via TTS and mirrored on
 * screen so the student never has to read to proceed (VI-02, VI-07, A11Y-06).
 * Examination workflow is intentionally not started here.
 */
export function WelcomeScreen() {
  const { theme, themePreference, setThemePreference, highContrast, setHighContrast } =
    useTheme();
  const engineRef = useRef<VoiceEngine | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceEngineStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>(VOICE_STATUS.initializing);
  const [errorCode, setErrorCode] = useState<VoiceEngineErrorCode | null>(null);
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [welcomeComplete, setWelcomeComplete] = useState(false);
  const [stopListening, setStopListening] = useState<(() => void) | null>(null);

  const reportError = useCallback(async (code: VoiceEngineErrorCode) => {
    const message = voiceErrorMessage(code);
    setErrorCode(code);
    setListening(false);
    setStatusMessage(message);
    await engineRef.current?.speak(message);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const voice = new VoiceEngine({
      language: config.sttLanguage,
      rate: config.ttsRate,
      onStatusChange: (status) => {
        if (!cancelled) setVoiceStatus(status);
      },
      onError: (error) => {
        if (!cancelled) setErrorCode(error.code);
      },
    });
    engineRef.current = voice;

    const speakError = async (code: VoiceEngineErrorCode) => {
      const message = voiceErrorMessage(code);
      setErrorCode(code);
      setListening(false);
      setStatusMessage(message);
      await voice.speak(message);
    };

    const runWelcome = async () => {
      setErrorCode(null);
      setWelcomeComplete(false);
      setStatusMessage(VOICE_STATUS.initializing);

      const initSpeech = await voice.speak(VOICE_STATUS.initializing);
      if (cancelled) return;
      if (!initSpeech.ok) {
        if (!initSpeech.cancelled) {
          await speakError(initSpeech.error?.code ?? 'speak-failed');
        }
        return;
      }

      const init = await voice.initialize();
      if (cancelled) return;
      if (!init.ready) {
        await speakError(init.error?.code ?? 'voices-unavailable');
        return;
      }

      setStatusMessage(VOICE_STATUS.ready);
      const spoken = await voice.speakAll(WELCOME_SPEECH_LINES);
      if (cancelled || spoken.cancelled) return;
      if (!spoken.ok) {
        await speakError(spoken.error?.code ?? 'speak-failed');
        return;
      }

      setWelcomeComplete(true);
      setStatusMessage('Welcome complete. You can begin when you are ready.');
    };

    void runWelcome();
    return () => {
      cancelled = true;
      engineRef.current = null;
      voice.dispose();
    };
    // Run once on app open; config is static runtime configuration.
  }, []);

  const repeatWelcome = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    stopListening?.();
    setListening(false);
    setErrorCode(null);
    setWelcomeComplete(false);
    setStatusMessage(WELCOME_REPEAT_LINE);

    const status = await engine.speak(WELCOME_REPEAT_LINE);
    if (!status.ok) {
      if (!status.cancelled) await reportError(status.error?.code ?? 'speak-failed');
      return;
    }
    const spoken = await engine.speakAll(WELCOME_SPEECH_LINES);
    if (!spoken.ok) {
      if (!spoken.cancelled) await reportError(spoken.error?.code ?? 'speak-failed');
      return;
    }
    setWelcomeComplete(true);
    setStatusMessage('Welcome complete. You can begin when you are ready.');
  }, [reportError, stopListening]);

  const confirmReady = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    stopListening?.();
    setListening(false);
    setErrorCode(null);
    setStatusMessage('You are ready to begin.');
    const spoken = await engine.speak(WELCOME_READY_LINE);
    if (!spoken.ok && !spoken.cancelled) {
      await reportError(spoken.error?.code ?? 'speak-failed');
    }
  }, [reportError, stopListening]);

  const listenForResponse = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setErrorCode(null);
    setLastHeard(null);
    // Barge-in: never play TTS while the microphone is capturing (VI-05, VI-06).
    await engine.stop();

    const stop = startWelcomeVoiceInput(config.sttLanguage, {
      onListening: () => {
        setListening(true);
        setStatusMessage(VOICE_STATUS.listening);
      },
      onCommand: (command, transcript) => {
        setListening(false);
        setLastHeard(transcript);
        if (command === 'ready') {
          void confirmReady();
        } else if (command === 'repeat') {
          void repeatWelcome();
        } else {
          setStatusMessage(WELCOME_UNRECOGNIZED_LINE);
          void engine.speak(WELCOME_UNRECOGNIZED_LINE);
        }
      },
      onError: (code) => {
        void reportError(code);
      },
      onEnd: () => setListening(false),
    });
    setStopListening(() => stop);
  }, [confirmReady, repeatWelcome, reportError]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening?.();
      setListening(false);
      setStatusMessage(VOICE_STATUS.stopped);
      return;
    }
    void listenForResponse();
  }, [listening, listenForResponse, stopListening]);

  const microphoneState: MicrophoneState = listening
    ? 'listening'
    : errorCode
      ? 'error'
      : voiceStatus === 'speaking'
        ? 'processing'
        : 'idle';

  const listeningState: ListeningState = listening
    ? 'listening'
    : voiceStatus === 'speaking'
      ? 'processing'
      : errorCode
        ? 'stopped'
        : 'idle';

  const themeOptions: readonly { value: ThemePreference; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  return (
    <ScreenContainer
      header="Welcome to ExamScribe"
      description="Your offline voice examination assistant. Every step is spoken aloud; no reading is required."
    >
      <Card tone="accent" accessibilityLabel="Welcome to ExamScribe">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          <Badge label="Voice guided" tone="brand" />
          <Badge label="Offline-first" tone="success" />
        </View>
        <AccessibleText variant="bodyLarge" color="accentSoftText">
          {WELCOME_SPEECH_LINES[1]}
        </AccessibleText>
      </Card>

      <StatusBanner
        tone={errorCode ? 'error' : listening ? 'info' : welcomeComplete ? 'success' : 'info'}
        title={
          errorCode
            ? 'Voice attention needed'
            : listening
              ? 'Listening for your response'
              : welcomeComplete
                ? 'Ready when you are'
                : 'Voice starting'
        }
        message={statusMessage}
      />

      <SectionHeader
        title="Your voice controls"
        caption="Press the Speak button, then say yes to begin or repeat to hear the welcome again."
      />
      <MicrophoneIndicator
        state={microphoneState}
        size="large"
        onPress={toggleListening}
        announceChanges={false}
      />
      <ListeningIndicator state={listeningState} contextLabel="Welcome voice status" />

      <AccessibleButton
        label={listening ? 'Stop listening' : 'Speak your response'}
        iconName={listening ? 'stop-circle' : 'mic'}
        variant={listening ? 'danger' : 'secondary'}
        hint="Press this, then say yes to begin or repeat to hear the instructions again."
        onPress={toggleListening}
      />
      <AccessibleButton
        label="Yes, I am ready to begin"
        iconName="checkmark-circle"
        variant="primary"
        hint="Confirms that you are ready. The examination steps will start next."
        loading={voiceStatus === 'speaking' && !welcomeComplete && !errorCode}
        onPress={() => void confirmReady()}
      />
      <AccessibleButton
        label="Repeat welcome instructions"
        iconName="volume-high"
        variant="outline"
        hint="Speaks the welcome and voice instructions again."
        onPress={() => void repeatWelcome()}
      />

      {lastHeard ? (
        <StatusBanner tone="info" title="I heard you say" message={lastHeard} />
      ) : null}

      <SectionHeader
        title="Spoken instructions"
        caption="Shown here for reference only. You can complete this step by voice."
      />
      <Card>
        {WELCOME_SPEECH_LINES.map((line, index) => (
          <AccessibleText key={index} variant="body" color="textPrimary">
            {line}
          </AccessibleText>
        ))}
      </Card>

      <SectionHeader title="Display" caption="Adjust contrast and theme at any time." />
      <SegmentedControl
        label="Theme mode"
        options={themeOptions}
        value={themePreference}
        onValueChange={setThemePreference}
      />
      <ToggleRow
        label="High contrast mode"
        description="Maximum text contrast and strong borders."
        value={highContrast}
        onValueChange={setHighContrast}
        iconName="contrast"
      />
    </ScreenContainer>
  );
}
