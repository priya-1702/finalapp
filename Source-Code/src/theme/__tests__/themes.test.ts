import {
  darkTheme,
  highContrastDarkTheme,
  highContrastLightTheme,
  lightTheme,
  resolveTheme,
} from '../themes';

describe('resolveTheme', () => {
  it('follows the system color scheme when preference is system', () => {
    expect(resolveTheme('system', 'light', false)).toBe(lightTheme);
    expect(resolveTheme('system', 'dark', false)).toBe(darkTheme);
  });

  it('honors explicit light and dark preferences', () => {
    expect(resolveTheme('light', 'dark', false)).toBe(lightTheme);
    expect(resolveTheme('dark', 'light', false)).toBe(darkTheme);
  });

  it('applies high-contrast variants for both modes', () => {
    expect(resolveTheme('system', 'light', true)).toBe(highContrastLightTheme);
    expect(resolveTheme('dark', 'light', true)).toBe(highContrastDarkTheme);
  });
});
