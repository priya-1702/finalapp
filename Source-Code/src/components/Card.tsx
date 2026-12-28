import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useTheme } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleText } from './AccessibleText';

export interface CardProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  tone?: 'default' | 'accent' | 'muted';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  title,
  subtitle,
  tone = 'default',
  accessibilityLabel,
  children,
  style,
}: CardProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;
  const background: Record<NonNullable<CardProps['tone']>, keyof ColorTokens> = {
    default: 'surface',
    accent: 'accentSoft',
    muted: 'surfaceMuted',
  };

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          backgroundColor: colors[background[tone]],
          borderRadius: radii.lg,
          borderWidth: theme.borderWidth,
          borderColor: tone === 'accent' ? colors.accentPrimary : colors.border,
          padding: spacing.xl,
          gap: spacing.md,
        },
        style,
      ]}
    >
      {title ? (
        <AccessibleText variant="heading" color="textPrimary" accessibilityRole="header">
          {title}
        </AccessibleText>
      ) : null}
      {subtitle ? (
        <AccessibleText variant="body" color="textSecondary">
          {subtitle}
        </AccessibleText>
      ) : null}
      {children}
    </View>
  );
}
