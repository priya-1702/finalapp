import { View } from 'react-native';
import { useTheme } from '@/src/theme';
import { AccessibleText } from './AccessibleText';

export interface SectionHeaderProps {
  title: string;
  caption?: string;
}

export function SectionHeader({ title, caption }: SectionHeaderProps) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AccessibleText variant="heading" color="textPrimary" accessibilityRole="header">
        {title}
      </AccessibleText>
      {caption ? (
        <AccessibleText variant="caption" color="textSecondary">
          {caption}
        </AccessibleText>
      ) : null}
    </View>
  );
}
