import { controls, motion, radii, spacing, typography } from './tokens';

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textOnAccent: string;
  accentPrimary: string;
  accentPrimaryPressed: string;
  accentSecondary: string;
  accentSoft: string;
  accentSoftText: string;
  success: string;
  successSoft: string;
  successText: string;
  warning: string;
  warningSoft: string;
  warningText: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  listening: string;
  listeningSoft: string;
  focus: string;
  disabled: string;
  disabledText: string;
  shadow: string;
}

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | ThemeMode;

export interface Theme {
  mode: ThemeMode;
  highContrast: boolean;
  colors: ColorTokens;
  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  controls: typeof controls;
  motion: typeof motion;
  borderWidth: number;
}

const shared = { typography, spacing, radii, controls, motion };

const lightColors: ColorTokens = {
  background: '#F7F8FF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EEF1FF',
  border: '#CBD5E1',
  borderStrong: '#64748B',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textOnAccent: '#FFFFFF',
  accentPrimary: '#5B21B6',
  accentPrimaryPressed: '#4C1D95',
  accentSecondary: '#1D4ED8',
  accentSoft: '#EDE9FE',
  accentSoftText: '#4C1D95',
  success: '#166534',
  successSoft: '#DCFCE7',
  successText: '#14532D',
  warning: '#92400E',
  warningSoft: '#FEF3C7',
  warningText: '#78350F',
  danger: '#991B1B',
  dangerSoft: '#FEE2E2',
  dangerText: '#7F1D1D',
  listening: '#5B21B6',
  listeningSoft: '#EDE9FE',
  focus: '#1D4ED8',
  disabled: '#E2E8F0',
  disabledText: '#475569',
  shadow: '#1E293B',
};

const darkColors: ColorTokens = {
  background: '#0B1020',
  surface: '#151C33',
  surfaceElevated: '#1D2745',
  surfaceMuted: '#222E52',
  border: '#475569',
  borderStrong: '#94A3B8',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textOnAccent: '#1E1038',
  accentPrimary: '#C4B5FD',
  accentPrimaryPressed: '#DDD6FE',
  accentSecondary: '#93C5FD',
  accentSoft: '#2E1F5C',
  accentSoftText: '#EDE9FE',
  success: '#86EFAC',
  successSoft: '#14331F',
  successText: '#BBF7D0',
  warning: '#FCD34D',
  warningSoft: '#3A2A0B',
  warningText: '#FDE68A',
  danger: '#FCA5A5',
  dangerSoft: '#3D1616',
  dangerText: '#FECACA',
  listening: '#DDD6FE',
  listeningSoft: '#2E1F5C',
  focus: '#FDE047',
  disabled: '#334155',
  disabledText: '#CBD5E1',
  shadow: '#000000',
};

/** Maximum contrast: pure black/white with dark purple/blue accents, heavy borders. */
const highContrastLightColors: ColorTokens = {
  ...lightColors,
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#000000',
  borderStrong: '#000000',
  textPrimary: '#000000',
  textSecondary: '#000000',
  accentPrimary: '#4C1D95',
  accentPrimaryPressed: '#2E1065',
  accentSecondary: '#1D4ED8',
  accentSoft: '#FFFFFF',
  accentSoftText: '#000000',
  success: '#14532D',
  successSoft: '#FFFFFF',
  successText: '#000000',
  warning: '#7C2D12',
  warningSoft: '#FFFFFF',
  warningText: '#000000',
  danger: '#7F1D1D',
  dangerSoft: '#FFFFFF',
  dangerText: '#000000',
  listening: '#4C1D95',
  listeningSoft: '#FFFFFF',
  focus: '#000000',
  disabledText: '#000000',
};

const highContrastDarkColors: ColorTokens = {
  ...darkColors,
  background: '#000000',
  surface: '#000000',
  surfaceElevated: '#000000',
  surfaceMuted: '#111827',
  border: '#FFFFFF',
  borderStrong: '#FFFFFF',
  textPrimary: '#FFFFFF',
  textSecondary: '#FFFFFF',
  accentPrimary: '#DDD6FE',
  accentPrimaryPressed: '#EDE9FE',
  accentSecondary: '#93C5FD',
  accentSoft: '#000000',
  accentSoftText: '#FFFFFF',
  success: '#86EFAC',
  successSoft: '#000000',
  successText: '#FFFFFF',
  warning: '#FDE047',
  warningSoft: '#000000',
  warningText: '#FFFFFF',
  danger: '#FCA5A5',
  dangerSoft: '#000000',
  dangerText: '#FFFFFF',
  listening: '#FDE047',
  listeningSoft: '#000000',
  focus: '#FFFFFF',
  disabledText: '#FFFFFF',
};

export const lightTheme: Theme = {
  mode: 'light',
  highContrast: false,
  colors: lightColors,
  ...shared,
  borderWidth: controls.borderWidth,
};

export const darkTheme: Theme = {
  mode: 'dark',
  highContrast: false,
  colors: darkColors,
  ...shared,
  borderWidth: controls.borderWidth,
};

export const highContrastLightTheme: Theme = {
  mode: 'light',
  highContrast: true,
  colors: highContrastLightColors,
  ...shared,
  borderWidth: controls.highContrastBorderWidth,
};

export const highContrastDarkTheme: Theme = {
  mode: 'dark',
  highContrast: true,
  colors: highContrastDarkColors,
  ...shared,
  borderWidth: controls.highContrastBorderWidth,
};

export function resolveTheme(
  preference: ThemePreference,
  systemMode: ThemeMode,
  highContrast: boolean,
): Theme {
  const mode = preference === 'system' ? systemMode : preference;
  if (highContrast) {
    return mode === 'dark' ? highContrastDarkTheme : highContrastLightTheme;
  }
  return mode === 'dark' ? darkTheme : lightTheme;
}
