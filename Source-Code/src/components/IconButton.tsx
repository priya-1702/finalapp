import { Pressable } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { useTheme } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleIcon } from './AccessibleIcon';
import type { IconName } from './AccessibleIcon';
import { usePressableFocus } from './usePressableFocus';

export interface IconButtonProps {
  iconName: IconName;
  /** Mandatory spoken name for the icon-only control. */
  accessibilityLabel: string;
  onPress: () => void;
  accessibilityHint?: string;
  tone?: 'primary' | 'neutral' | 'danger';
  size?: number;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  iconName,
  accessibilityLabel,
  onPress,
  accessibilityHint,
  tone = 'neutral',
  size,
  disabled = false,
  testID,
  style,
}: IconButtonProps) {
  const { theme, reducedMotion } = useTheme();
  const { focused, focusProps } = usePressableFocus();
  const { colors, controls, radii } = theme;
  const dimension = Math.max(controls.minIconButtonSize, size ?? controls.minIconButtonSize);

  const tones: Record<NonNullable<IconButtonProps['tone']>, keyof ColorTokens> = {
    primary: 'accentPrimary',
    neutral: 'surfaceMuted',
    danger: 'danger',
  };
  const iconColor: keyof ColorTokens =
    tone === 'neutral' ? 'textPrimary' : 'textOnAccent';

  return (
    <Pressable
      {...focusProps}
      onPress={() => {
        if (disabled) return;
        if (!reducedMotion) {
          impactAsync(ImpactFeedbackStyle.Light).catch(() => undefined);
        }
        onPress();
      }}
      disabled={disabled}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [
        {
          width: dimension,
          height: dimension,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.md,
          borderWidth: theme.borderWidth,
          borderColor: focused ? colors.focus : colors.borderStrong,
          backgroundColor: disabled ? colors.disabled : colors[tones[tone]],
          opacity: pressed && !reducedMotion ? 0.88 : 1,
        },
        style,
      ]}
    >
      <AccessibleIcon
        name={iconName}
        size={Math.round(dimension * 0.42)}
        color={disabled ? 'disabledText' : iconColor}
        decorative
      />
    </Pressable>
  );
}
