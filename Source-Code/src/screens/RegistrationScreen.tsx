import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  AccessibleButton,
  AccessibleText,
  Card,
  ListeningIndicator,
  MicrophoneIndicator,
  ScreenContainer,
  SectionHeader,
  StatusBanner,
} from '@/src/components';
import type { ListeningState, MicrophoneState } from '@/src/components';
import { config } from '@/src/config/env';
import {
  VOICE_STATUS,
  createStudentDetailsConfirmation,
  createVoiceConfirmationController,
  isConfirmationVoiceInputSupported,
  isRegistrationVoiceSupported,
  normalizeSpokenName,
  parseConfirmationCommand,
  startConfirmationVoiceInput,
  startNameCapture,
  validateSpokenName,
  voiceErrorMessage,
} from '@/src/services';
import type { VoiceEngine, VoiceEngineErrorCode } from '@/src/services';
import {
  REGISTRATION_CONFIRMED,
  REGISTRATION_NAME_NO_SPEECH,
  REGISTRATION_NAME_PROMPT,
  REGISTRATION_NAME_UNCLEAR,
  REGISTRATION_RETRY_NAME,
} from '@/src/services';
import { useTheme } from '@/src/theme';

export interface RegistrationScreenProps {
  engine: VoiceEngine;
  onRegistered: (displayName: string) => Promise<void> | void;
}

type Step = 'askingName' | 'confirmingName' | 'saving' | 'done';

/**
 * Voice-based student registration (FR-01, VI-02, VI-08, VI-09).
 * Uses reusable voice confirmations for student details (yes/no/repeat/cancel/go back).
 */
export function RegistrationScreen({ engine, onRegistered }: RegistrationScreenProps) {
  const { theme } = useTheme();
  const [step, setStep] = useState<Step>('askingName');
  const [listening, setListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState(REGISTRATION_NAME_PROMPT);
  const [heardText, setHeardText] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<VoiceEngineErrorCode | null>(null);
  const [saving, setSaving] = useState(false);
  const stopCaptureRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);
  const promptedRef = useRef(false);
  const savingRef = useRef(false);

  const stopListening = useCallback(() => {
    stopCaptureRef.current?.();
    stopCaptureRef.current = null;
    setListening(false);
  }, []);

  const speakStatus = useCallback(
    async (message: string, code?: VoiceEngineErrorCode) => {
      if (!mountedRef.current) return;
      setStatusMessage(message);
      setErrorCode(code ?? null);
      await engine.speak(message);
    },
    [engine],
  );

  const [confirmation] = useState(() =>
    createVoiceConfirmationController({
      speak: async (message) => {
        setStatusMessage(message);
        await engine.speak(message);
      },
      onPrompt: (message) => setStatusMessage(message),
    }),
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCaptureRef.current?.();
      confirmation.reset();
    };
  }, [confirmation]);

  const handleNameTranscript = useCallback(
    async (transcript: string) => {
      const cleaned = normalizeSpokenName(transcript);
      const raw = transcript.trim();
      const command = parseConfirmationCommand(raw);

      // Allow voice control during name entry without treating command words as a name.
      if (command === 'cancel') {
        setHeardText(raw);
        await speakStatus('Registration cancelled. Say your name when you are ready.');
        return;
      }
      if (command === 'repeat') {
        setHeardText(raw);
        await speakStatus(REGISTRATION_NAME_PROMPT);
        return;
      }

      setHeardText(cleaned || raw);
      const result = validateSpokenName(transcript);
      if (!result.name) {
        const message =
          result.reason === 'empty' ? REGISTRATION_NAME_NO_SPEECH : REGISTRATION_NAME_UNCLEAR;
        await speakStatus(message);
        return;
      }

      const name = result.name;
      setCandidateName(name);
      setStep('confirmingName');
      setErrorCode(null);

      const request = createStudentDetailsConfirmation({
        name,
        onConfirm: async () => {
          if (savingRef.current || !mountedRef.current) return;
          savingRef.current = true;
          setSaving(true);
          setStep('saving');
          setErrorCode(null);
          setStatusMessage('Saving your name on this device.');
          await engine.speak('Saving your name on this device.');
          try {
            await onRegistered(name);
            if (!mountedRef.current) return;
            setStep('done');
            setStatusMessage(REGISTRATION_CONFIRMED);
            await engine.speak(REGISTRATION_CONFIRMED);
          } catch {
            if (!mountedRef.current) return;
            setStep('confirmingName');
            setSaving(false);
            savingRef.current = false;
            await speakStatus('I could not save your name. Please try again, or ask for help.', 'speak-failed');
            return;
          }
          setSaving(false);
          savingRef.current = false;
        },
        onChange: async () => {
          if (!mountedRef.current) return;
          confirmation.reset();
          setStep('askingName');
          setCandidateName(null);
          setHeardText(null);
          setErrorCode(null);
          setStatusMessage(REGISTRATION_RETRY_NAME);
          await engine.speak(REGISTRATION_RETRY_NAME);
        },
        onCancel: async () => {
          if (!mountedRef.current) return;
          setStep('askingName');
          setCandidateName(null);
          setStatusMessage('Registration cancelled. Press Speak my name when you are ready.');
        },
      });

      await confirmation.start(request);
    },
    [confirmation, engine, onRegistered, speakStatus],
  );

  const startNameListening = useCallback(async () => {
    stopListening();
    confirmation.reset();
    setErrorCode(null);
    setHeardText(null);
    await engine.stop();
    const stop = startNameCapture(config.sttLanguage, {
      onListening: () => {
        setListening(true);
        setStatusMessage(VOICE_STATUS.listening);
      },
      onTranscript: (transcript) => {
        setListening(false);
        void handleNameTranscript(transcript);
      },
      onError: (code) => {
        setListening(false);
        const message = code === 'no-speech' ? REGISTRATION_NAME_NO_SPEECH : voiceErrorMessage(code);
        void speakStatus(message, code);
      },
      onEnd: () => setListening(false),
    });
    stopCaptureRef.current = stop;
  }, [confirmation, engine, handleNameTranscript, speakStatus, stopListening]);

  useEffect(() => {
    if (!promptedRef.current) {
      promptedRef.current = true;
      void (async () => {
        setStep('askingName');
        setCandidateName(null);
        setHeardText(null);
        setErrorCode(null);
        setStatusMessage(REGISTRATION_NAME_PROMPT);
        await engine.speak(REGISTRATION_NAME_PROMPT);
        if (mountedRef.current) {
          await startNameListening();
        }
      })();
    }
  }, [engine, startNameListening]);

  const confirmByCommand = useCallback(
    async (command: 'yes' | 'no' | 'repeat' | 'cancel' | 'continue' | 'goBack') => {
      stopListening();
      setErrorCode(null);
      await engine.stop();
      await confirmation.handleCommand(command);
    },
    [confirmation, engine, stopListening],
  );

  const startConfirmationListening = useCallback(async () => {
    if (!candidateName) return;
    stopListening();
    setErrorCode(null);
    await engine.stop();
    const stop = startConfirmationVoiceInput(config.sttLanguage, {
      onListening: () => {
        setListening(true);
        setStatusMessage(VOICE_STATUS.listening);
      },
      onCommand: (command, transcript) => {
        setListening(false);
        setHeardText(transcript);
        void confirmation.handleCommand(command);
      },
      onError: (code) => {
        setListening(false);
        void speakStatus(voiceErrorMessage(code), code);
      },
      onEnd: () => setListening(false),
    });
    stopCaptureRef.current = stop;
  }, [candidateName, confirmation, engine, speakStatus, stopListening]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
      setStatusMessage(VOICE_STATUS.stopped);
      return;
    }
    if (step === 'confirmingName') {
      void startConfirmationListening();
    } else {
      void startNameListening();
    }
  }, [listening, startConfirmationListening, startNameListening, step, stopListening]);

  const microphoneState: MicrophoneState = listening
    ? 'listening'
    : errorCode
      ? 'error'
      : saving
        ? 'processing'
        : 'idle';

  const listeningState: ListeningState = listening
    ? 'listening'
    : saving
      ? 'processing'
      : errorCode
        ? 'stopped'
        : 'idle';

  const voiceSupported = isRegistrationVoiceSupported() || isConfirmationVoiceInputSupported();

  return (
    <ScreenContainer
      header="Student registration"
      description="Speak your name. No typing is required for normal registration."
    >
      <Card tone="accent" accessibilityLabel="Voice registration">
        <AccessibleText variant="bodyLarge" color="accentSoftText">
          ExamScribe asks for your name, speaks it back, and saves it only after you confirm.
        </AccessibleText>
      </Card>

      <StatusBanner
        tone={errorCode ? 'error' : step === 'done' ? 'success' : 'info'}
        title={
          errorCode
            ? 'Voice attention needed'
            : step === 'confirmingName'
              ? 'Confirm your name'
              : step === 'done'
                ? 'Name saved'
                : 'Name entry'
        }
        message={statusMessage}
      />

      <SectionHeader
        title="Voice controls"
        caption="Press Speak, then answer clearly. You can also use the buttons below."
      />
      <MicrophoneIndicator
        state={microphoneState}
        size="large"
        onPress={toggleListening}
        announceChanges={false}
      />
      <ListeningIndicator state={listeningState} contextLabel="Registration voice status" />

      {!voiceSupported ? (
        <StatusBanner
          tone="warning"
          title="Voice capture unavailable here"
          message="On this device or platform, voice recognition is not available. Use a supported Android device for the normal voice registration flow."
        />
      ) : null}

      {step === 'askingName' ? (
        <AccessibleButton
          label={listening ? 'Stop listening' : 'Speak my name'}
          iconName={listening ? 'stop-circle' : 'mic'}
          variant={listening ? 'danger' : 'primary'}
          hint="Press, then say your full name."
          onPress={toggleListening}
        />
      ) : null}

      {step === 'confirmingName' ? (
        <View style={{ gap: theme.spacing.md }}>
          <Card accessibilityLabel={`Recognized name ${candidateName ?? ''}`}>
            <AccessibleText variant="label" color="textSecondary">
              I heard
            </AccessibleText>
            <AccessibleText variant="title" color="textPrimary">
              {candidateName ?? 'No name yet'}
            </AccessibleText>
          </Card>
          <AccessibleButton
            label="Yes, my name is correct"
            iconName="checkmark-circle"
            variant="primary"
            onPress={() => void confirmByCommand('yes')}
            loading={saving}
            disabled={saving}
          />
          <AccessibleButton
            label="No, say my name again"
            iconName="refresh"
            variant="outline"
            onPress={() => void confirmByCommand('no')}
            disabled={saving}
          />
          <AccessibleButton
            label={listening ? 'Stop listening' : 'Answer by voice'}
            iconName={listening ? 'stop-circle' : 'mic'}
            variant={listening ? 'danger' : 'secondary'}
            hint="Press, then say yes, no, repeat, cancel, continue, or go back."
            onPress={toggleListening}
            disabled={saving}
          />
          <AccessibleButton
            label="Repeat question"
            iconName="volume-high"
            variant="ghost"
            onPress={() => void confirmByCommand('repeat')}
            disabled={saving}
          />
        </View>
      ) : null}

      {step === 'done' ? (
        <StatusBanner
          tone="success"
          title="Registration complete"
          message={`Saved name: ${candidateName ?? ''}.`}
        />
      ) : null}

      {heardText ? (
        <StatusBanner tone="info" title="Last heard" message={heardText} liveRegion={false} />
      ) : null}
    </ScreenContainer>
  );
}