import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useTheme, announce } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleIcon } from './AccessibleIcon';
import type { IconName } from './AccessibleIcon';
import { AccessibleText } from './AccessibleText';

export type BannerTone = 'info' | 'success' | 'warning' | 'error';

export interface StatusBannerProps {
  tone: BannerTone;
  title: string;
  message?: string;
  /** Announces changed status to screen readers (polite for info/success, assertive for warning/error). */
  liveRegion?: boolean;
  iconName?: IconName;
}

const TONE_CONFIG: Record<
  BannerTone,
  {
    icon: IconName;
    bg: keyof ColorTokens;
    border: keyof ColorTokens;
    text: keyof ColorTokens;
  }
> = {
  info: {
    icon: 'information-circle',
    bg: 'accentSoft',
    border: 'accentSecondary',
    text: 'accentSoftText',
  },
  success: {
    icon: 'checkmark-circle',
    bg: 'successSoft',
    border: 'success',
    text: 'successText',
  },
  warning: {
    icon: 'warning',
    bg: 'warningSoft',
    border: 'warning',
    text: 'warningText',
  },
  error: {
    icon: 'alert-circle',
    bg: 'dangerSoft',
    border: 'danger',
    text: 'dangerText',
  },
};

export function StatusBanner({
  tone,
  title,
  message,
  liveRegion = true,
  iconName,
}: StatusBannerProps) {
  const { theme, screenReaderEnabled } = useTheme();
  const { colors, radii, spacing } = theme;
  const config = TONE_CONFIG[tone];
  const announcement = `${title}${message ? `. ${message}` : ''}`;
  const lastAnnounced = useRef<string>('');

  useEffect(() => {
    if (!liveRegion || lastAnnounced.current === announcement) return;
    lastAnnounced.current = announcement;
    announce(announcement, screenReaderEnabled);
  }, [announcement, liveRegion, screenReaderEnabled]);

  return (
    <View
      accessible
      accessibilityRole={tone === 'error' || tone === 'warning' ? 'alert' : 'summary'}
      accessibilityLabel={announcement}
      accessibilityLiveRegion={
        !liveRegion ? 'none' : tone === 'error' || tone === 'warning' ? 'assertive' : 'polite'
      }
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.md,
        borderWidth: theme.borderWidth + 1,
        borderColor: colors[config.border],
        backgroundColor: colors[config.bg],
      }}
    >
      <AccessibleIcon
        name={iconName ?? config.icon}
        size={28}
        color={config.text}
        decorative
      />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AccessibleText variant="label" color={config.text}>
          {title}
        </AccessibleText>
        {message ? (
          <AccessibleText variant="body" color={config.text}>
            {message}
          </AccessibleText>
        ) : null}
      </View>
    </View>
  );
}
