import { useCallback, useEffect, useState } from 'react';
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
  studentProfileStore,
  voiceErrorMessage,
} from '@/src/services';
import type { StudentProfile, VoiceEngineErrorCode, VoiceEngineStatus } from '@/src/services';
import {
  WELCOME_READY_LINE,
  WELCOME_REPEAT_LINE,
  WELCOME_SPEECH_LINES,
  WELCOME_UNRECOGNIZED_LINE,
} from '@/src/services';
import { useTheme } from '@/src/theme';
import type { ThemePreference } from '@/src/theme';
import { RegistrationScreen } from './RegistrationScreen';

export function WelcomeScreen() {
  const { theme, themePreference, setThemePreference, highContrast, setHighContrast } =
    useTheme();
  const [voiceStatus, setVoiceStatus] = useState<VoiceEngineStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>(VOICE_STATUS.initializing);
  const [errorCode, setErrorCode] = useState<VoiceEngineErrorCode | null>(null);
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [welcomeComplete, setWelcomeComplete] = useState(false);
  const [registrationRequested, setRegistrationRequested] = useState(false);
  const [registeredName, setRegisteredName] = useState<string | null>(null);
  const [stopListening, setStopListening] = useState<(() => void) | null>(null);
  const [engine] = useState(
    () =>
      new VoiceEngine({
        language: config.sttLanguage,
        rate: config.ttsRate,
        onStatusChange: (status) => setVoiceStatus(status),
        onError: (error) => setErrorCode(error.code),
      }),
  );

  const reportError = useCallback(
    async (code: VoiceEngineErrorCode) => {
      const message = voiceErrorMessage(code);
      setErrorCode(code);
      setListening(false);
      setStatusMessage(message);
      await engine.speak(message);
    },
    [engine],
  );

  useEffect(() => {
    let cancelled = false;

    const speakError = async (code: VoiceEngineErrorCode) => {
      const message = voiceErrorMessage(code);
      setErrorCode(code);
      setListening(false);
      setStatusMessage(message);
      await engine.speak(message);
    };

    const runWelcome = async () => {
      setErrorCode(null);
      setWelcomeComplete(false);
      setStatusMessage(VOICE_STATUS.initializing);

      const initSpeech = await engine.speak(VOICE_STATUS.initializing);
      if (cancelled) return;
      if (!initSpeech.ok) {
        if (!initSpeech.cancelled) await speakError(initSpeech.error?.code ?? 'speak-failed');
        return;
      }

      const init = await engine.initialize();
      if (cancelled) return;
      if (!init.ready) {
        await speakError(init.error?.code ?? 'voices-unavailable');
        return;
      }

      const existing = await studentProfileStore.load().catch(() => null);
      if (cancelled) return;
      if (existing?.displayName) setRegisteredName(existing.displayName);

      setStatusMessage(VOICE_STATUS.ready);
      const spoken = await engine.speakAll(WELCOME_SPEECH_LINES);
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
      engine.dispose();
    };
  }, [engine]);

  const repeatWelcome = useCallback(async () => {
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
  }, [engine, reportError, stopListening]);

  const beginRegistration = useCallback(async () => {
    stopListening?.();
    setListening(false);
    setErrorCode(null);
    setStatusMessage('You are ready to begin. Registration will start now.');
    const spoken = await engine.speak(`${WELCOME_READY_LINE} I will now ask for your name.`);
    if (!spoken.ok && !spoken.cancelled) {
      await reportError(spoken.error?.code ?? 'speak-failed');
      return;
    }
    setRegistrationRequested(true);
  }, [engine, reportError, stopListening]);

  const listenForResponse = useCallback(async () => {
    setErrorCode(null);
    setLastHeard(null);
    await engine.stop();
    const stop = startWelcomeVoiceInput(config.sttLanguage, {
      onListening: () => {
        setListening(true);
        setStatusMessage(VOICE_STATUS.listening);
      },
      onCommand: (command, transcript) => {
        setListening(false);
        setLastHeard(transcript);
        if (command === 'ready') void beginRegistration();
        else if (command === 'repeat') void repeatWelcome();
        else {
          setStatusMessage(WELCOME_UNRECOGNIZED_LINE);
          void engine.speak(WELCOME_UNRECOGNIZED_LINE);
        }
      },
      onError: (code) => void reportError(code),
      onEnd: () => setListening(false),
    });
    setStopListening(() => stop);
  }, [beginRegistration, engine, repeatWelcome, reportError]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening?.();
      setListening(false);
      setStatusMessage(VOICE_STATUS.stopped);
      return;
    }
    void listenForResponse();
  }, [listening, listenForResponse, stopListening]);

  const handleRegistered = useCallback(
    async (displayName: string) => {
      await studentProfileStore.save({ displayName } satisfies StudentProfile);
      setRegisteredName(displayName);
    },
    [],
  );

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

  if (registrationRequested) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <RegistrationScreen engine={engine} onRegistered={handleRegistered} />
        {registeredName ? (
          <View style={{ paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.xl }}>
            <StatusBanner
              tone="success"
              title="Registered student"
              message={`Saved on this device: ${registeredName}`}
            />
          </View>
        ) : null}
      </View>
    );
  }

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

      {registeredName ? (
        <StatusBanner
          tone="success"
          title="Student profile on this device"
          message={`Registered name: ${registeredName}`}
        />
      ) : null}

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
        hint="Confirms that you are ready and starts voice registration."
        loading={voiceStatus === 'speaking' && !welcomeComplete && !errorCode}
        onPress={() => void beginRegistration()}
      />
      <AccessibleButton
        label="Repeat welcome instructions"
        iconName="volume-high"
        variant="outline"
        hint="Speaks the welcome and voice instructions again."
        onPress={() => void repeatWelcome()}
      />

      {lastHeard ? <StatusBanner tone="info" title="I heard you say" message={lastHeard} /> : null}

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
