import { View } from 'react-native';
import { useTheme } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleText } from './AccessibleText';

export type BadgeTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  accessibilityLabel?: string;
}

export function Badge({ label, tone = 'brand', accessibilityLabel }: BadgeProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;
  const tones: Record<BadgeTone, { bg: keyof ColorTokens; text: keyof ColorTokens }> = {
    brand: { bg: 'accentSoft', text: 'accentSoftText' },
    success: { bg: 'successSoft', text: 'successText' },
    warning: { bg: 'warningSoft', text: 'warningText' },
    danger: { bg: 'dangerSoft', text: 'dangerText' },
    neutral: { bg: 'surfaceMuted', text: 'textPrimary' },
  };
  const scheme = tones[tone];

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={{
        alignSelf: 'flex-start',
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: radii.pill,
        borderWidth: theme.borderWidth,
        borderColor: colors[scheme.text],
        backgroundColor: colors[scheme.bg],
      }}
    >
      <AccessibleText variant="caption" color={scheme.text}>
        {label}
      </AccessibleText>
    </View>
  );
}
