import { useColorScheme } from 'react-native';
import { createContext, useContext, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { resolveTheme } from './themes';
import type { Theme, ThemePreference } from './themes';
import { useReducedMotion, useScreenReaderEnabled } from './useAccessibilityFlags';

export interface ThemeContextValue {
  theme: Theme;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  reducedMotion: boolean;
  screenReaderEnabled: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemMode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const reducedMotion = useReducedMotion();
  const screenReaderEnabled = useScreenReaderEnabled();
  const [themePreference, setThemePreference] = useState<ThemePreference>('system');
  const [highContrast, setHighContrast] = useState(false);

  const value = useMemo<ThemeContextValue>(() => {
    const theme = resolveTheme(themePreference, systemMode, highContrast);
    return {
      theme,
      themePreference,
      setThemePreference,
      highContrast,
      setHighContrast,
      reducedMotion,
      screenReaderEnabled,
    };
  }, [themePreference, systemMode, highContrast, reducedMotion, screenReaderEnabled]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return context;
}
