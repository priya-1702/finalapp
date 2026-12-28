/**
 * ExamScribe design tokens.
 * Purple / blue / white visual identity with accessibility-first sizing and contrast.
 * All typography scales with the OS font-size setting (allowFontScaling stays enabled).
 */

export const palette = {
  purple: {
    50: '#F5F3FF',
    100: '#EDE9FE',
    200: '#DDD6FE',
    300: '#C4B5FD',
    400: '#A78BFA',
    600: '#7C3AED',
    700: '#6D28D9',
    800: '#5B21B6',
    900: '#4C1D95',
  },
  blue: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    300: '#93C5FD',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },
  neutral: {
    white: '#FFFFFF',
    black: '#000000',
    slate50: '#F8FAFC',
    slate100: '#F1F5F9',
    slate200: '#E2E8F0',
    slate300: '#CBD5E1',
    slate400: '#94A3B8',
    slate500: '#64748B',
    slate600: '#475569',
    slate700: '#334155',
    slate800: '#1E293B',
    slate900: '#0F172A',
    ink950: '#0B1020',
  },
} as const;

export const typography = {
  fontFamily: 'System',
  display: { fontSize: 34, lineHeight: 44, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 28, lineHeight: 38, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 22, lineHeight: 32, fontWeight: '700' as const },
  bodyLarge: { fontSize: 20, lineHeight: 30, fontWeight: '500' as const },
  body: { fontSize: 18, lineHeight: 28, fontWeight: '400' as const },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  button: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
} as const;

export type TextVariant = Exclude<keyof typeof typography, 'fontFamily'>;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export type SpacingToken = keyof typeof spacing;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const controls = {
  /** WCAG 2.2 AA / A11Y-03 minimum touch target. */
  minTouchTarget: 48,
  minButtonHeight: 56,
  minIconButtonSize: 56,
  minToggleRowHeight: 64,
  borderWidth: 1,
  highContrastBorderWidth: 2,
  focusOutlineWidth: 3,
  focusOutlineOffset: 2,
} as const;

export const motion = {
  fast: 180,
  normal: 280,
  pulse: 1100,
} as const;
