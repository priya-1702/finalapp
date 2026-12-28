import { Text } from 'react-native';
import type { TextProps, TextStyle } from 'react-native';
import { useTheme } from '@/src/theme';
import type { ColorTokens, TextVariant } from '@/src/theme';

export interface AccessibleTextProps extends Omit<TextProps, 'style'> {
  variant?: TextVariant;
  color?: keyof ColorTokens;
  style?: TextStyle | TextStyle[];
  /** Keep true so the text follows the student's OS font-size preference. */
  allowFontScaling?: boolean;
}

export function AccessibleText({
  variant = 'body',
  color = 'textPrimary',
  style,
  allowFontScaling = true,
  ...rest
}: AccessibleTextProps) {
  const { theme } = useTheme();
  return (
    <Text
      allowFontScaling={allowFontScaling}
      style={[
        { fontFamily: theme.typography.fontFamily },
        theme.typography[variant],
        { color: theme.colors[color] },
        style,
      ]}
      {...rest}
    />
  );
}
