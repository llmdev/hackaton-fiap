import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY } from '../theme/metrics.ts';
import { useTheme, useThemedStyles } from '../theme/theme-provider.tsx';

export interface SwitchRowProps {
  /** Rótulo visível e nome do interruptor. */
  label: string;
  /** O que muda quando liga; o leitor de tela lê como dica. */
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

/**
 * Linha com interruptor (Rotininha.Switch): a linha inteira é o alvo de toque e um só elemento para o
 * leitor de tela, com papel `switch`, o estado ligado/desligado e a descrição como dica.
 */
export function SwitchRow({ label, description, value, onValueChange, disabled = false }: SwitchRowProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.row, disabled && styles.disabled]}
    >
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={onValueChange}
          trackColor={{ false: theme.colors['line-strong'], true: theme.colors.primary }}
          thumbColor={theme.colors.surface}
        />
      </View>
    </Pressable>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'], minHeight: t.size['target-kid'] },
    disabled: { opacity: DISABLED_OPACITY },
    text: { flex: 1, gap: t.spacing['space-1'] },
    label: { ...t.text['body-lg'], color: t.colors.ink },
    description: { ...t.text.caption, color: t.colors['ink-muted'] },
  });
}
