import {
  contrastRatio,
  meetsWcagAAA,
  meetsWcagAA,
  meetsWcagUI,
} from '../contrast';
import {
  darkTheme,
  highContrastDarkTheme,
  highContrastLightTheme,
  lightTheme,
} from '../themes';
import { controls, typography } from '../tokens';
import type { ColorTokens, Theme } from '../themes';

type ColorPair = [keyof ColorTokens, keyof ColorTokens];

const textPairs: ColorPair[] = [
  ['textPrimary', 'background'],
  ['textPrimary', 'surface'],
  ['textPrimary', 'surfaceMuted'],
  ['textPrimary', 'accentSoft'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['textSecondary', 'surfaceMuted'],
  ['textOnAccent', 'accentPrimary'],
  ['textOnAccent', 'accentSecondary'],
  ['textOnAccent', 'danger'],
  ['accentPrimary', 'surface'],
  ['accentSoftText', 'accentSoft'],
  ['successText', 'successSoft'],
  ['warningText', 'warningSoft'],
  ['dangerText', 'dangerSoft'],
  ['surface', 'danger'],
  ['disabledText', 'disabled'],
];

const uiPairs: ColorPair[] = [
  ['borderStrong', 'surface'],
  ['focus', 'surface'],
  ['accentPrimary', 'surface'],
  ['listening', 'listeningSoft'],
  ['success', 'surface'],
  ['warning', 'surface'],
  ['danger', 'surface'],
];

const themes: Theme[] = [
  lightTheme,
  darkTheme,
  highContrastLightTheme,
  highContrastDarkTheme,
];

describe('WCAG contrast utilities', () => {
  it('matches known reference ratios', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#000000', '#000000')).toBeCloseTo(1, 5);
  });
});

describe.each(themes.map((theme) => [themeLabel(theme), theme] as const))(
  '%s theme tokens',
  (_label, theme) => {
    it('meets WCAG 2.2 AA (>= 4.5:1) for every text pair', () => {
      const failures = textPairs.filter(
        ([fg, bg]) => !meetsWcagAA(theme.colors[fg], theme.colors[bg]),
      );
      expect(failures).toEqual([]);
    });

    it('meets WCAG 2.2 AA (>= 3:1) for interactive and state indicators', () => {
      const failures = uiPairs.filter(
        ([fg, bg]) => !meetsWcagUI(theme.colors[fg], theme.colors[bg]),
      );
      expect(failures).toEqual([]);
    });
  },
);

describe('high contrast themes', () => {
  it('meet WCAG AAA (>= 7:1) for primary text on main surfaces', () => {
    for (const theme of [highContrastLightTheme, highContrastDarkTheme]) {
      expect(meetsWcagAAA(theme.colors.textPrimary, theme.colors.background)).toBe(true);
      expect(meetsWcagAAA(theme.colors.textPrimary, theme.colors.surface)).toBe(true);
      expect(meetsWcagAAA(theme.colors.textSecondary, theme.colors.surface)).toBe(true);
    }
  });

  it('use stronger borders than standard themes', () => {
    expect(highContrastLightTheme.borderWidth).toBeGreaterThan(lightTheme.borderWidth);
    expect(highContrastDarkTheme.borderWidth).toBeGreaterThan(darkTheme.borderWidth);
  });
});

describe('accessibility-first sizing tokens', () => {
  it('keeps touch targets and controls at or above 48 dp', () => {
    expect(controls.minTouchTarget).toBeGreaterThanOrEqual(48);
    expect(controls.minButtonHeight).toBeGreaterThanOrEqual(48);
    expect(controls.minIconButtonSize).toBeGreaterThanOrEqual(48);
    expect(controls.minToggleRowHeight).toBeGreaterThanOrEqual(48);
  });

  it('keeps readable typography at or above 14 dp with 18 dp body text', () => {
    const sizes = Object.values(typography)
      .filter((token) => typeof token === 'object' && 'fontSize' in token)
      .map((token) => ('fontSize' in token ? token.fontSize : 0));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
    expect(typography.body.fontSize).toBeGreaterThanOrEqual(18);
    expect(typography.bodyLarge.fontSize).toBeGreaterThanOrEqual(20);
  });
});

function themeLabel(theme: Theme): string {
  return `${theme.mode}${theme.highContrast ? ' high-contrast' : ''}`;
}
