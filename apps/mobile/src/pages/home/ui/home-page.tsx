import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useRouter } from 'expo-router';
import { Button, strokeWidth, useThemedStyles } from '@rotininha/ui-mobile';
import { AppHeader } from '../../../widgets/app-header/index.ts';

/** "Meu dia" da Criança (placeholder): as tarefas do dia entram com a feature do Meu dia (#18). */
export function HomePage() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();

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
        {/* Trocar de criança ou abrir a área do Responsável passa sempre pelo login dele (ADR-0017). */}
        <Button variant="quiet" size="sm" onPress={() => router.push('/responsavel/entrar')}>
          Sou responsável
        </Button>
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
