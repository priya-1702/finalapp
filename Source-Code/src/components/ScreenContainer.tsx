import { ScrollView, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useTheme } from '@/src/theme';
import { AccessibleText } from './AccessibleText';

export interface ScreenContainerProps extends PropsWithChildren {
  header?: string;
  description?: string;
  scroll?: boolean;
}

export function ScreenContainer({
  header,
  description,
  scroll = true,
  children,
}: ScreenContainerProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const content = (
    <View
      style={{
        padding: spacing.xl,
        gap: spacing.xl,
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      {header ? (
        <View style={{ gap: spacing.sm }}>
          <AccessibleText variant="title" color="textPrimary" accessibilityRole="header">
            {header}
          </AccessibleText>
          {description ? (
            <AccessibleText variant="body" color="textSecondary">
              {description}
            </AccessibleText>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          accessible={false}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}
