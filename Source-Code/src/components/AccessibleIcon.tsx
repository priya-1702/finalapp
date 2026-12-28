import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export interface AccessibleIconProps {
  name: IconName;
  size?: number;
  color?: keyof ColorTokens;
  /** Required for meaningful icons; decorative icons must set decorative. */
  accessibilityLabel?: string;
  decorative?: boolean;
}

export function AccessibleIcon({
  name,
  size = 24,
  color = 'textPrimary',
  accessibilityLabel,
  decorative = false,
}: AccessibleIconProps) {
  const { theme } = useTheme();
  const icon = (
    <Ionicons
      name={name}
      size={size}
      color={theme.colors[color]}
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : accessibilityLabel}
      importantForAccessibility={decorative ? 'no' : 'auto'}
    />
  );

  if (decorative) {
    return <View importantForAccessibility="no">{icon}</View>;
  }
  return icon;
}
