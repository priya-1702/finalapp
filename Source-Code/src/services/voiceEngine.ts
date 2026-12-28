import * as Speech from 'expo-speech';
import type { SpeechOptions, Voice } from 'expo-speech';
import { voiceErrorMessage } from './voiceMessages';
import type { VoiceEngineErrorCode } from './voiceMessages';

export type VoiceEngineStatus = 'idle' | 'initializing' | 'ready' | 'speaking' | 'error';

export interface VoiceEngineError {
  code: VoiceEngineErrorCode;
  message: string;
}

export interface VoiceInitResult {
  ready: boolean;
  voice: Voice | null;
  error?: VoiceEngineError;
}

export interface SpeakResult {
  ok: boolean;
  cancelled?: boolean;
  error?: VoiceEngineError;
}

export interface SpeechAdapter {
  speak(text: string, options?: SpeechOptions): void;
  stop(): Promise<void>;
  isSpeakingAsync(): Promise<boolean>;
  getAvailableVoicesAsync(): Promise<Voice[]>;
}

export const expoSpeechAdapter: SpeechAdapter = {
  speak: (text, options) => Speech.speak(text, options),
  stop: () => Speech.stop(),
  isSpeakingAsync: () => Speech.isSpeakingAsync(),
  getAvailableVoicesAsync: () => Speech.getAvailableVoicesAsync(),
};

export interface VoiceEngineOptions {
  adapter?: SpeechAdapter;
  language?: string;
  rate?: number;
  voiceIdentifier?: string;
  /** Safety net for Android TTS engines that never emit onDone (NFR-01). */
  utteranceTimeoutMs?: number;
  onStatusChange?: (status: VoiceEngineStatus) => void;
  onError?: (error: VoiceEngineError) => void;
}

/**
 * Offline-first TTS engine backed by expo-speech (ARCHITECTURE.md §Voice Processing).
 * Serializes utterances, exposes status/error callbacks and supports barge-in stop.
 * A SpeechAdapter can be injected for deterministic tests (NFR-09).
 */
export class VoiceEngine {
  private readonly adapter: SpeechAdapter;
  private readonly language: string;
  private readonly rate: number;
  private readonly voiceIdentifier?: string;
  private readonly utteranceTimeoutMs?: number;
  private readonly onStatusChange?: (status: VoiceEngineStatus) => void;
  private readonly onError?: (error: VoiceEngineError) => void;

  private status: VoiceEngineStatus = 'idle';
  private selectedVoice: Voice | null = null;
  private queue: Promise<void> = Promise.resolve();
  private generation = 0;
  private disposed = false;

  constructor(options: VoiceEngineOptions = {}) {
    this.adapter = options.adapter ?? expoSpeechAdapter;
    this.language = options.language ?? 'en-US';
    this.rate = options.rate ?? 1.0;
    this.voiceIdentifier = options.voiceIdentifier;
    this.utteranceTimeoutMs = options.utteranceTimeoutMs;
    this.onStatusChange = options.onStatusChange;
    this.onError = options.onError;
  }

  getStatus(): VoiceEngineStatus {
    return this.status;
  }

  getSelectedVoice(): Voice | null {
    return this.selectedVoice;
  }

  async initialize(): Promise<VoiceInitResult> {
    this.setStatus('initializing');
    try {
      const voices = await this.adapter.getAvailableVoicesAsync();
      if (this.disposed) {
        return { ready: false, voice: null };
      }
      if (!Array.isArray(voices) || voices.length === 0) {
        return this.failInitialization('voices-unavailable');
      }

      const lowerLanguage = this.language.toLowerCase();
      const shortLanguage = lowerLanguage.split('-')[0] ?? lowerLanguage;
      const preferred =
        voices.find(
          (voice) =>
            voice.identifier === this.voiceIdentifier ||
            voice.language?.toLowerCase() === lowerLanguage,
        ) ??
        voices.find((voice) => voice.language?.toLowerCase().startsWith(shortLanguage)) ??
        voices[0] ??
        null;

      this.selectedVoice = preferred;
      this.setStatus('ready');
      return { ready: true, voice: preferred };
    } catch {
      return this.failInitialization('voices-unavailable');
    }
  }

  speak(text: string, options: { rate?: number } = {}): Promise<SpeakResult> {
    if (this.disposed) {
      return Promise.resolve({ ok: false, cancelled: true });
    }
    const generationAtQueue = this.generation;
    const task = this.queue.then(() => {
      if (this.disposed || generationAtQueue !== this.generation) {
        return { ok: false, cancelled: true } satisfies SpeakResult;
      }
      return this.runUtterance(text, options);
    });
    this.queue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  async speakAll(lines: readonly string[], options: { rate?: number } = {}): Promise<SpeakResult> {
    for (const line of lines) {
      const result = await this.speak(line, options);
      if (!result.ok) return result;
    }
    return { ok: true };
  }

  /** Barge-in: stop current playback and cancel queued utterances. */
  async stop(): Promise<void> {
    this.generation += 1;
    this.setStatus('ready');
    try {
      await this.adapter.stop();
    } catch {
      // Stop failures must not block a retry.
    }
  }

  dispose(): void {
    this.disposed = true;
    void this.stop();
  }

  private failInitialization(code: VoiceEngineErrorCode): VoiceInitResult {
    const error: VoiceEngineError = { code, message: voiceErrorMessage(code) };
    this.setStatus('error');
    this.notifyError(error);
    return { ready: false, voice: null, error };
  }

  private runUtterance(text: string, options: { rate?: number }): Promise<SpeakResult> {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return Promise.resolve({ ok: true });
    }
    const generationAtStart = this.generation;

    return new Promise<SpeakResult>((resolve) => {
      let settled = false;
      const timeoutMs = this.utteranceTimeoutMs ?? Math.max(6000, trimmed.length * 140);
      const timer = setTimeout(() => {
        if (settled || generationAtStart !== this.generation) return;
        void this.adapter.stop().catch(() => undefined);
        finish({
          ok: false,
          error: { code: 'speak-timeout', message: voiceErrorMessage('speak-timeout') },
        });
      }, timeoutMs);

      const finish = (result: SpeakResult) => {
        if (settled) return;
        clearTimeout(timer);
        settled = true;
        if (!result.ok && result.error) {
          this.setStatus('error');
          this.notifyError(result.error);
        } else {
          this.setStatus('ready');
        }
        resolve(result);
      };

      try {
        this.adapter.speak(trimmed, {
          language: this.language,
          rate: options.rate ?? this.rate,
          voice: this.selectedVoice?.identifier ?? this.voiceIdentifier,
          onStart: () => {
            if (generationAtStart === this.generation && !settled) {
              this.setStatus('speaking');
            }
          },
          onDone: () => finish({ ok: true }),
          onStopped: () => finish({ ok: false, cancelled: true }),
          onError: () =>
            finish({
              ok: false,
              error: {
                code: 'speak-failed',
                message: voiceErrorMessage('speak-failed'),
              },
            }),
        });
      } catch {
        finish({
          ok: false,
          error: { code: 'speak-failed', message: voiceErrorMessage('speak-failed') },
        });
      }
    });
  }

  private setStatus(status: VoiceEngineStatus): void {
    this.status = status;
    this.onStatusChange?.(status);
  }

  private notifyError(error: VoiceEngineError): void {
    this.onError?.(error);
  }
}
