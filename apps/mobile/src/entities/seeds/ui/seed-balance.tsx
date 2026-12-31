import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Icon, useTheme, useThemedStyles } from '@rotininha/ui-mobile';

/** Saldo de sementes da criança (componente `SeedChip` do DS): ícone de semente e o número em destaque. */
export function SeedBalance({ seeds }: { seeds: number }) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={seeds === 1 ? 'Você tem 1 semente' : `Você tem ${seeds} sementes`} style={styles.chip}>
      <Icon name="semente" size="sm" color={theme.colors.seed} />
      <Text style={styles.number}>{seeds}</Text>
      <Text style={styles.label}>{seeds === 1 ? 'semente' : 'sementes'}</Text>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing['space-1'],
      minHeight: t.size['target-min'] - t.spacing['space-2'],
      paddingLeft: t.spacing['space-2'],
      paddingRight: t.spacing['space-3'],
      borderRadius: t.radius['radius-pill'],
      backgroundColor: t.colors['seed-soft'],
    },
    number: { ...t.text['title-3'], color: t.colors.seed, fontVariant: ['tabular-nums'] },
    label: { ...t.text.label, color: t.colors.seed },
  });
}
