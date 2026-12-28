import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useTheme, announce } from '@/src/theme';
import type { ColorTokens } from '@/src/theme';
import { AccessibleIcon } from './AccessibleIcon';
import type { IconName } from './AccessibleIcon';
import { AccessibleText } from './AccessibleText';
import { usePressableFocus } from './usePressableFocus';

export type MicrophoneState = 'idle' | 'listening' | 'processing' | 'muted' | 'error';

export interface MicrophoneIndicatorProps {
  state: MicrophoneState;
  size?: 'regular' | 'large';
  customLabel?: string;
  onPress?: () => void;
  /** Announce state changes to screen readers (VI-05, A11Y-06). */
  announceChanges?: boolean;
}

const STATE_CONFIG: Record<
  MicrophoneState,
  {
    icon: IconName;
    label: string;
    hint: string;
    tone: keyof ColorTokens;
    soft: keyof ColorTokens;
  }
> = {
  idle: {
    icon: 'mic-outline',
    label: 'Microphone ready',
    hint: 'Start dictation when you are ready to speak.',
    tone: 'accentSecondary',
    soft: 'accentSoft',
  },
  listening: {
    icon: 'mic',
    label: 'Listening - speak your answer',
    hint: 'Speak now. Say stop listening when you have finished.',
    tone: 'listening',
    soft: 'listeningSoft',
  },
  processing: {
    icon: 'reload',
    label: 'Converting speech to text',
    hint: 'Please wait until your words appear in the answer field.',
    tone: 'accentSecondary',
    soft: 'accentSoft',
  },
  muted: {
    icon: 'mic-off',
    label: 'Microphone muted',
    hint: 'Unmute the microphone to dictate an answer.',
    tone: 'danger',
    soft: 'dangerSoft',
  },
  error: {
    icon: 'alert-circle',
    label: 'Microphone unavailable',
    hint: 'Check microphone permission and try again, or use a non-voice input.',
    tone: 'danger',
    soft: 'dangerSoft',
  },
};

export function MicrophoneIndicator({
  state,
  size = 'regular',
  customLabel,
  onPress,
  announceChanges = true,
}: MicrophoneIndicatorProps) {
  const { theme, reducedMotion, screenReaderEnabled } = useTheme();
  const { focused, focusProps } = usePressableFocus();
  const { colors, radii, spacing, controls, motion } = theme;
  const config = STATE_CONFIG[state];
  const label = customLabel ?? config.label;
  const [pulse] = useState(() => new Animated.Value(1));
  const lastAnnounced = useRef<string>('');

  useEffect(() => {
    if (announceChanges && lastAnnounced.current !== `${label}. ${config.hint}`) {
      lastAnnounced.current = `${label}. ${config.hint}`;
      announce(`${label}. ${config.hint}`, screenReaderEnabled);
    }
  }, [announceChanges, config.hint, label, screenReaderEnabled]);

  useEffect(() => {
    if (state !== 'listening' || reducedMotion) {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.62,
          duration: motion.pulse,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: motion.pulse,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [state, reducedMotion, pulse, motion.pulse]);

  const badgeSize = size === 'large' ? 72 : controls.minIconButtonSize;
  const badge = (
    <Animated.View
      accessible={false}
      importantForAccessibility="no"
      style={{
        width: badgeSize,
        height: badgeSize,
        borderRadius: radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors[config.soft],
        borderWidth: state === 'listening' || theme.highContrast ? 3 : theme.borderWidth,
        borderColor: colors[config.tone],
        opacity: pulse,
      }}
    >
      <AccessibleIcon
        name={config.icon}
        size={size === 'large' ? 34 : 26}
        color={config.tone}
        decorative
      />
    </Animated.View>
  );

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.lg,
        padding: spacing.md,
        borderRadius: radii.lg,
        backgroundColor: colors.surface,
        borderWidth: theme.borderWidth,
        borderColor: colors[config.tone],
        minHeight: badgeSize + spacing.md * 2,
      }}
    >
      {badge}
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AccessibleText
          variant={size === 'large' ? 'heading' : 'bodyLarge'}
          color="textPrimary"
        >
          {label}
        </AccessibleText>
        <AccessibleText variant="caption" color="textSecondary">
          {config.hint}
        </AccessibleText>
      </View>
    </View>
  );

  const a11yProps = {
    accessible: true,
    accessibilityRole: onPress ? ('button' as const) : ('none' as const),
    accessibilityLabel: `${label}. ${config.hint}`,
    accessibilityHint: onPress ? 'Activate to change microphone state.' : undefined,
    accessibilityState: { busy: state === 'processing' },
    accessibilityLiveRegion: 'polite' as const,
  };

  if (onPress) {
    return (
      <Pressable
        {...a11yProps}
        {...focusProps}
        onPress={onPress}
        style={() => ({
          borderRadius: radii.lg,
          borderWidth: focused ? theme.controls.focusOutlineWidth : 0,
          borderColor: colors.focus,
          padding: focused ? spacing.xs : 0,
        })}
      >
        {content}
      </Pressable>
    );
  }

  return <View {...a11yProps}>{content}</View>;
}
