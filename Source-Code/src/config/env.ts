/**
 * Typed, non-secret runtime configuration for ExamScribe.
 * Expo embeds only EXPO_PUBLIC_* values into the client bundle; never place
 * service-role keys, signing keys, or candidate data in environment variables.
 */
const readString = (value: string | undefined, fallback: string): string =>
  value && value.trim().length > 0 ? value.trim() : fallback;

const readBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim().toLowerCase() === 'true';
};

const readNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return value !== undefined && value.trim() !== '' && Number.isFinite(parsed)
    ? parsed
    : fallback;
};

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface AppConfig {
  appName: string;
  environment: AppEnvironment;
  apiBaseUrl: string;
  offlineFirst: boolean;
  syncEnabled: boolean;
  sttLanguage: string;
  ttsRate: number;
  vadTimeoutMs: number;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
}

const rawEnvironment = readString(process.env.EXPO_PUBLIC_ENV, 'development');

export const config: AppConfig = {
  appName: readString(process.env.EXPO_PUBLIC_APP_NAME, 'ExamScribe'),
  environment:
    rawEnvironment === 'production' || rawEnvironment === 'staging'
      ? rawEnvironment
      : 'development',
  apiBaseUrl: readString(
    process.env.EXPO_PUBLIC_API_BASE_URL,
    'http://10.0.2.2:8000',
  ),
  offlineFirst: readBoolean(process.env.EXPO_PUBLIC_OFFLINE_FIRST, true),
  syncEnabled: readBoolean(process.env.EXPO_PUBLIC_SYNC_ENABLED, false),
  sttLanguage: readString(process.env.EXPO_PUBLIC_STT_LANGUAGE, 'en-US'),
  ttsRate: readNumber(process.env.EXPO_PUBLIC_TTS_RATE, 1.0),
  vadTimeoutMs: readNumber(process.env.EXPO_PUBLIC_VAD_TIMEOUT_MS, 2500),
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || null,
  supabasePublishableKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null,
};
