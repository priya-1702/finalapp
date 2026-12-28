import type { SpeechOptions, Voice } from 'expo-speech';
import { VoiceEngine } from '../voiceEngine';
import type { SpeechAdapter } from '../voiceEngine';
import { voiceErrorMessage } from '../voiceMessages';

const sampleVoice: Voice = {
  identifier: 'en-US-test-voice',
  name: 'Test Voice',
  quality: 'Default' as Voice['quality'],
  language: 'en-US',
};

function createAdapter(overrides: Partial<SpeechAdapter> = {}): SpeechAdapter & {
  spoken: { text: string; options?: SpeechOptions }[];
} {
  const spoken: { text: string; options?: SpeechOptions }[] = [];
  return {
    spoken,
    speak: (text, options) => {
      spoken.push({ text, options });
      options?.onStart?.();
      options?.onDone?.();
    },
    stop: jest.fn(async () => undefined),
    isSpeakingAsync: jest.fn(async () => false),
    getAvailableVoicesAsync: jest.fn(async () => [sampleVoice]),
    ...overrides,
  };
}

describe('VoiceEngine', () => {
  it('initializes and selects the voice matching the configured language', async () => {
    const adapter = createAdapter({
      getAvailableVoicesAsync: jest.fn(async () => [
        { ...sampleVoice, identifier: 'fr-FR', language: 'fr-FR' },
        sampleVoice,
      ]),
    });
    const statuses: string[] = [];
    const engine = new VoiceEngine({
      adapter,
      language: 'en-US',
      rate: 1.1,
      onStatusChange: (status) => statuses.push(status),
    });

    const result = await engine.initialize();
    expect(result.ready).toBe(true);
    expect(result.voice?.identifier).toBe('en-US-test-voice');
    expect(statuses).toContain('initializing');
    expect(statuses).toContain('ready');
  });

  it('reports a spoken error when no TTS voices are installed', async () => {
    const errors: string[] = [];
    const adapter = createAdapter({ getAvailableVoicesAsync: jest.fn(async () => []) });
    const engine = new VoiceEngine({
      adapter,
      onError: (error) => errors.push(error.code),
    });

    const result = await engine.initialize();
    expect(result.ready).toBe(false);
    expect(result.error?.code).toBe('voices-unavailable');
    expect(result.error?.message).toBe(voiceErrorMessage('voices-unavailable'));
    expect(errors).toEqual(['voices-unavailable']);
    expect(engine.getStatus()).toBe('error');
  });

  it('speaks a sequence in order with the configured language and rate', async () => {
    const adapter = createAdapter();
    const engine = new VoiceEngine({ adapter, language: 'en-US', rate: 1.25 });
    await engine.initialize();

    const result = await engine.speakAll(['Welcome to ExamScribe.', 'Are you ready to begin?']);
    expect(result.ok).toBe(true);
    expect(adapter.spoken.map((entry) => entry.text)).toEqual([
      'Welcome to ExamScribe.',
      'Are you ready to begin?',
    ]);
    expect(adapter.spoken[0]?.options?.language).toBe('en-US');
    expect(adapter.spoken[0]?.options?.rate).toBe(1.25);
    expect(adapter.spoken[0]?.options?.voice).toBe('en-US-test-voice');
  });

  it('stops the sequence and reports onError when an utterance fails', async () => {
    const adapter = createAdapter();
    const engine = new VoiceEngine({
      adapter,
      onError: jest.fn(),
    });
    adapter.speak = (text, options) => {
      adapter.spoken.push({ text, options });
      options?.onError?.(new Error('TTS failed'));
    };

    const result = await engine.speakAll(['First.', 'Second.']);
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('speak-failed');
    expect(result.error?.message).toBe(voiceErrorMessage('speak-failed'));
    expect(adapter.spoken).toHaveLength(1);
    expect(engine.getStatus()).toBe('error');
  });

  it('detects stalled TTS playback via the utterance timeout', async () => {
    jest.useFakeTimers();
    try {
      const adapter = createAdapter({
        speak: (text, options) => {
          adapter.spoken.push({ text, options });
          // Never emit onDone or onError: simulates a hung TTS engine.
        },
      });
      const engine = new VoiceEngine({ adapter, utteranceTimeoutMs: 3000 });
      const promise = engine.speak('Stalled utterance.');

      await jest.advanceTimersByTimeAsync(3000);
      const result = await promise;
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('speak-timeout');
      expect(adapter.stop).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('cancels queued utterances when stopped for barge-in', async () => {
    const adapter = createAdapter({
      speak: (text, options) => {
        adapter.spoken.push({ text, options });
      },
    });
    const engine = new VoiceEngine({ adapter });
    const first = engine.speak('Long welcome message.');
    const second = engine.speak('Second message.');

    await engine.stop();
    const firstResult = await first;
    const secondResult = await second;
    expect(firstResult.cancelled).toBe(true);
    expect(secondResult.cancelled).toBe(true);
    expect(adapter.stop).toHaveBeenCalled();
  });
});
