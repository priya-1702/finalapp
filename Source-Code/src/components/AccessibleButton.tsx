import { ActivityIndicator, Pressable } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { useTheme } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleIcon } from './AccessibleIcon';
import type { IconName } from './AccessibleIcon';
import { AccessibleText } from './AccessibleText';
import { usePressableFocus } from './usePressableFocus';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

export interface AccessibleButtonProps {
  /** Spoken label; required so every control has an explicit accessible name. */
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  iconName?: IconName;
  iconPosition?: 'start' | 'end';
  hint?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Plays a light haptic cue for non-visual confirmation (A11Y-05). */
  haptic?: boolean;
  fullWidth?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function AccessibleButton({
  label,
  onPress,
  variant = 'primary',
  iconName,
  iconPosition = 'start',
  hint,
  disabled = false,
  loading = false,
  haptic = true,
  fullWidth = false,
  testID,
  style,
}: AccessibleButtonProps) {
  const { theme, reducedMotion } = useTheme();
  const { focused, focusProps } = usePressableFocus();
  const { colors, controls, radii, spacing } = theme;
  const isDisabled = disabled || loading;

  const variantColors: Record<
    ButtonVariant,
    { bg: keyof ColorTokens; text: keyof ColorTokens; border: keyof ColorTokens }
  > = {
    primary: { bg: 'accentPrimary', text: 'textOnAccent', border: 'accentPrimary' },
    secondary: { bg: 'accentSecondary', text: 'textOnAccent', border: 'accentSecondary' },
    outline: { bg: 'surface', text: 'accentPrimary', border: 'accentPrimary' },
    danger: { bg: 'danger', text: 'surface', border: 'danger' },
    ghost: { bg: 'surfaceMuted', text: 'textPrimary', border: 'border' },
  };
  const scheme = variantColors[variant];
  const iconColor: keyof ColorTokens = isDisabled ? 'disabledText' : scheme.text;

  const handlePress = () => {
    if (isDisabled) return;
    if (haptic && !reducedMotion) {
      impactAsync(ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onPress();
  };

  return (
    <Pressable
      {...focusProps}
      onPress={handlePress}
      disabled={isDisabled}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: controls.minButtonHeight,
          minWidth: controls.minTouchTarget,
          width: fullWidth ? '100%' : undefined,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.xl,
          borderRadius: radii.md,
          borderWidth: theme.borderWidth + (focused ? 1 : 0),
          borderColor: focused ? colors.focus : colors[scheme.border],
          backgroundColor: isDisabled ? colors.disabled : colors[scheme.bg],
          opacity: pressed && !reducedMotion ? 0.88 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={colors[scheme.text]}
          accessibilityLabel="Loading"
          size="small"
        />
      ) : null}
      {!loading && iconName && iconPosition === 'start' ? (
        <AccessibleIcon name={iconName} size={24} color={iconColor} decorative />
      ) : null}
      <AccessibleText
        variant="button"
        color={isDisabled ? 'disabledText' : scheme.text}
        allowFontScaling
      >
        {label}
      </AccessibleText>
      {!loading && iconName && iconPosition === 'end' ? (
        <AccessibleIcon name={iconName} size={24} color={iconColor} decorative />
      ) : null}
    </Pressable>
  );
}
