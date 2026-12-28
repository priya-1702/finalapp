import { useState } from 'react';
import type { PressableProps } from 'react-native';

/** Tracks keyboard/switch focus for a visible high-contrast focus ring (A11Y-07). */
export function usePressableFocus(): {
  focused: boolean;
  focusProps: Pick<PressableProps, 'onFocus' | 'onBlur'>;
} {
  const [focused, setFocused] = useState(false);
  return {
    focused,
    focusProps: {
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  };
}
