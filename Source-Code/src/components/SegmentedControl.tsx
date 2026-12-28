import { Pressable, View } from 'react-native';
import { useTheme } from '@/src/theme';
import { AccessibleText } from './AccessibleText';
import { usePressableFocus } from './usePressableFocus';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  accessibilityHint?: string;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onValueChange,
}: SegmentedControlProps<T>) {
  const { theme } = useTheme();
  const { spacing } = theme;

  return (
    <View
      accessible
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        gap: spacing.sm,
      }}
    >
      <AccessibleText variant="label" color="textPrimary" accessibilityRole="header">
        {label}
      </AccessibleText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <SegmentedOptionButton
              key={option.value}
              option={option}
              selected={selected}
              onSelect={onValueChange}
            />
          );
        })}
      </View>
    </View>
  );
}

function SegmentedOptionButton<T extends string>({
  option,
  selected,
  onSelect,
}: {
  option: SegmentedOption<T>;
  selected: boolean;
  onSelect: (value: T) => void;
}) {
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;
  const { focused, focusProps } = usePressableFocus();

  return (
    <Pressable
      {...focusProps}
      onPress={() => onSelect(option.value)}
      accessible
      accessibilityRole="radio"
      accessibilityLabel={option.label}
      accessibilityHint={option.accessibilityHint}
      accessibilityState={{ selected }}
      style={{
        minHeight: theme.controls.minButtonHeight,
        minWidth: theme.controls.minTouchTarget,
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.md,
        borderWidth: selected || theme.highContrast ? theme.borderWidth + 1 : theme.borderWidth,
        borderColor: focused
          ? colors.focus
          : selected
            ? colors.accentPrimary
            : colors.borderStrong,
        backgroundColor: selected ? colors.accentPrimary : colors.surface,
      }}
    >
      <AccessibleText
        variant="label"
        color={selected ? 'textOnAccent' : 'textPrimary'}
      >
        {option.label}
      </AccessibleText>
    </Pressable>
  );
}
