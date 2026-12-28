import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { useTheme, announce } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleIcon } from './AccessibleIcon';
import { AccessibleText } from './AccessibleText';

export type ListeningState = 'idle' | 'listening' | 'processing' | 'stopped';

export interface ListeningIndicatorProps {
  state: ListeningState;
  /** Additional text such as "Question 3" or "Punctuation: period". */
  contextLabel?: string;
  showBars?: boolean;
  announceChanges?: boolean;
}

const STATE_CONFIG: Record<
  ListeningState,
  { label: string; icon: 'mic' | 'reload' | 'volume-high' | 'stop-circle'; tone: keyof ColorTokens }
> = {
  idle: { label: 'Ready to listen', icon: 'volume-high', tone: 'accentSecondary' },
  listening: { label: 'Listening - speak now', icon: 'mic', tone: 'listening' },
  processing: { label: 'Processing your speech', icon: 'reload', tone: 'accentSecondary' },
  stopped: { label: 'Not listening', icon: 'stop-circle', tone: 'textSecondary' },
};

const BAR_HEIGHTS = [12, 20, 28, 20, 12];

export function ListeningIndicator({
  state,
  contextLabel,
  showBars = true,
  announceChanges = true,
}: ListeningIndicatorProps) {
  const { theme, reducedMotion, screenReaderEnabled } = useTheme();
  const { colors, radii, spacing, motion } = theme;
  const config = STATE_CONFIG[state];
  const [animated] = useState(() => BAR_HEIGHTS.map(() => new Animated.Value(1)));
  const lastAnnounced = useRef<string>('');

  useEffect(() => {
    const message = contextLabel ? `${contextLabel}. ${config.label}` : config.label;
    if (announceChanges && lastAnnounced.current !== message) {
      lastAnnounced.current = message;
      announce(message, screenReaderEnabled);
    }
  }, [announceChanges, config.label, contextLabel, screenReaderEnabled]);

  useEffect(() => {
    if (state !== 'listening' || reducedMotion || !showBars) {
      animated.forEach((value) => value.setValue(1));
      return;
    }
    const animations = animated.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 0.45 + (index % 3) * 0.2,
            duration: motion.pulse - index * 60,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 1,
            duration: motion.pulse - index * 60,
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [animated, motion.pulse, reducedMotion, showBars, state]);

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={contextLabel ? `${contextLabel}. ${config.label}` : config.label}
      accessibilityLiveRegion="polite"
      accessibilityState={{ busy: state === 'processing' }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: theme.controls.minTouchTarget,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.pill,
        backgroundColor: colors.surfaceMuted,
        borderWidth: theme.borderWidth + (state === 'listening' || theme.highContrast ? 1 : 0),
        borderColor: colors[config.tone],
      }}
    >
      <AccessibleIcon name={config.icon} size={24} color={config.tone} decorative />
      {showBars ? (
        <View
          importantForAccessibility="no"
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
        >
          {BAR_HEIGHTS.map((height, index) => (
            <Animated.View
              key={index}
              style={{
                width: 4,
                height,
                borderRadius: 2,
                backgroundColor: colors[config.tone],
                transform: [{ scaleY: animated[index] ?? 1 }],
              }}
            />
          ))}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AccessibleText variant="label" color="textPrimary">
          {contextLabel ? `${contextLabel} - ${config.label}` : config.label}
        </AccessibleText>
      </View>
    </View>
  );
}
