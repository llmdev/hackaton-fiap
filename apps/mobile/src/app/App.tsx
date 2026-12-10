import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet, Text } from 'react-native';
import { nativeTheme as t } from '@rotininha/design-tokens';

export function App() {
  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Rotininha</Text>
      <Text style={styles.subtitle}>Em construção.</Text>
    </SafeAreaView>
  );
}

// Estilos só com tokens (ADR-0005).
const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.spacing.sm,
    padding: t.spacing.xl,
    backgroundColor: t.colors.background,
  },
  title: {
    fontSize: t.fontSizes.xxl,
    fontWeight: t.fontWeights.bold,
    lineHeight: t.lineHeight(t.fontSizes.xxl, 'tight'),
    color: t.colors.primary,
  },
  subtitle: {
    fontSize: t.fontSizes.md,
    lineHeight: t.lineHeight(t.fontSizes.md),
    color: t.colors.textMuted,
  },
});

export default App;
