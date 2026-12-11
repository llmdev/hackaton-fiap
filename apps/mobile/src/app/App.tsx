import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { SafeAreaView, StyleSheet, Text } from 'react-native';
import { fontSources } from '../theme/fonts';
import { ThemeProvider, useTheme } from '../theme/theme-provider';

export function App() {
  const [fontsLoaded] = useFonts(fontSources);
  if (!fontsLoaded) return null;

  return (
    <ThemeProvider themeId="sol">
      <Home />
    </ThemeProvider>
  );
}

function Home() {
  const t = useTheme();
  // Estilos só com tokens do design system (ADR-0005, ADR-0011).
  const styles = useMemo(
    () =>
      StyleSheet.create({
        page: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.spacing['space-2'],
          padding: t.spacing['space-5'],
          backgroundColor: t.colors.bg,
        },
        title: { ...t.text.display, color: t.colors.primary },
        subtitle: { ...t.text['body-lg'], color: t.colors['ink-muted'] },
      }),
    [t],
  );

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar style="dark" />
      <Text style={styles.title}>rotininha</Text>
      <Text style={styles.subtitle}>Um passo de cada vez.</Text>
    </SafeAreaView>
  );
}

export default App;
