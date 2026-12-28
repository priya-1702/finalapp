import { Switch, View } from 'react-native';
import { useTheme } from '@/src/theme';
import { AccessibleText } from './AccessibleText';
import { AccessibleIcon } from './AccessibleIcon';
import type { IconName } from './AccessibleIcon';

export interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  iconName?: IconName;
  disabled?: boolean;
}

export function ToggleRow({
  label,
  description,
  value,
  onValueChange,
  iconName,
  disabled = false,
}: ToggleRowProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  return (
    <View
      accessible
      accessibilityLabel={`${label}${description ? `. ${description}` : ''}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: theme.controls.minToggleRowHeight,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.md,
        backgroundColor: colors.surface,
        borderWidth: theme.borderWidth,
        borderColor: colors.border,
      }}
    >
      {iconName ? <AccessibleIcon name={iconName} size={24} color="accentPrimary" decorative /> : null}
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AccessibleText variant="label" color="textPrimary">
          {label}
        </AccessibleText>
        {description ? (
          <AccessibleText variant="caption" color="textSecondary">
            {description}
          </AccessibleText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessible
        accessibilityLabel={label}
        accessibilityHint={description}
        accessibilityState={{ checked: value, disabled }}
        trackColor={{ false: colors.borderStrong, true: colors.accentSecondary }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.borderStrong}
      />
    </View>
  );
}
