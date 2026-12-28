import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useThemedStyles } from '@rotininha/ui-mobile';
import { usePreferences } from '../../../entities/preferences/index.ts';
import { PaletteSoundForm } from '../../../features/change-palette-sound/index.ts';
import { AppHeader } from '../../../widgets/app-header/index.ts';

/** "Cores e som": o que a Criança ajusta sozinha no app (ADR-0022). O resto quem muda é um responsável, no site. */
export function MyPreferencesPage() {
  const styles = useThemedStyles(createStyles);
  const { preferences, update } = usePreferences();

  return (
    <View style={styles.page}>
      <AppHeader title="Cores e som" variant="compact" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.lead}>Escolha as cores do seu app. Tamanho da letra e outros ajustes ficam com um responsável.</Text>
        <PaletteSoundForm preferences={preferences} onChange={update} />
      </ScrollView>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.colors.bg },
    content: { gap: t.spacing['space-5'], paddingHorizontal: t.spacing['space-4'], paddingBottom: t.spacing['space-6'] },
    lead: { ...t.text.body, color: t.colors['ink-muted'] },
  });
}
