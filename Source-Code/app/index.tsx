import { StyleSheet, Text, View } from 'react-native';
import { config } from '@/src/config/env';

/** Minimal configuration bootstrap screen; examination features are not yet implemented. */
export default function IndexScreen() {
  return (
    <View style={styles.container} accessible>
      <Text style={styles.title} accessibilityRole="header">
        {config.appName}
      </Text>
      <Text style={styles.subtitle}>
        Offline-first voice examination assistant - project configured.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
});
