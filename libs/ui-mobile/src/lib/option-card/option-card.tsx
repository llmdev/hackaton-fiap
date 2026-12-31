import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY, strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export interface OptionCardProps {
  label: string;
  /** Linha de apoio sob o rótulo (ex.: quantas sementes vale). */
  detail?: string;
  /** Ícone grande acima do rótulo. */
  icon?: ReactNode;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

/**
 * Opção de escolha única do design system (`ChoiceGroup`): um cartão grande que se toca inteiro. Use dentro
 * de um grupo com `accessibilityRole="radiogroup"`; cada opção é um `radio` com o estado marcado.
 */
export function OptionCard({ label, detail, icon, selected, onPress, disabled = false }: OptionCardProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.selected, pressed && !selected && styles.pressed, disabled && styles.disabled]}
    >
      {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      {selected ? (
        <View style={styles.check} importantForAccessibility="no-hide-descendants">
          <Text style={styles.checkMark}>✓</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function createStyles(t: NativeTheme) {
  const check = t.spacing['space-5'] + t.spacing['space-1'];
  return StyleSheet.create({
    option: {
      flex: 1,
      minHeight: t.size['target-kid'] * 2,
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.spacing['space-2'],
      paddingVertical: t.spacing['space-5'],
      paddingHorizontal: t.spacing['space-3'],
      borderRadius: t.radius['radius-lg'],
      borderWidth: strokeWidth(t),
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
    },
    selected: { borderWidth: strokeWidth(t) * 1.5, borderColor: t.colors.primary, backgroundColor: t.colors['primary-soft'] },
    pressed: { backgroundColor: t.colors['surface-sunken'] },
    disabled: { opacity: DISABLED_OPACITY },
    label: { ...t.text.label, color: t.colors.ink, textAlign: 'center' },
    selectedLabel: { color: t.colors['primary-ink'] },
    detail: { ...t.text.caption, color: t.colors['ink-muted'], textAlign: 'center' },
    check: {
      position: 'absolute',
      top: t.spacing['space-2'],
      right: t.spacing['space-2'],
      width: check,
      height: check,
      borderRadius: check / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.primary,
    },
    checkMark: { ...t.text.label, color: t.colors['on-primary'] },
  });
}
