import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth, useThemedStyles } from '@rotininha/ui-mobile';
import { AppHeader } from '../../../widgets/app-header/index.ts';

/** Tela inicial de exemplo: mostra o cabeçalho padrão. As tarefas do dia entram com a feature do Meu dia. */
export function HomePage() {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.page}>
      <AppHeader title="Meu dia" subtitle="Um passo de cada vez." />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Seu dia
        </Text>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Suas tarefas de hoje vão aparecer aqui.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.colors.bg },
    content: { gap: t.spacing['space-3'], paddingHorizontal: t.spacing['space-4'], paddingBottom: t.spacing['space-5'] },
    sectionTitle: { ...t.text['title-2'], color: t.colors.ink },
    empty: {
      padding: t.spacing['space-5'],
      borderRadius: t.radius['radius-lg'],
      borderWidth: strokeWidth(t),
      borderStyle: 'dashed',
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
    },
    emptyText: { ...t.text.body, color: t.colors['ink-muted'] },
  });
}
