import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY, strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export interface SegmentedOption<Value extends string> {
  value: Value;
  label: string;
  /** Desenho antes do texto (ex.: as cores de uma paleta). Escondido do leitor de tela. */
  leading?: ReactNode;
}

export interface SegmentedProps<Value extends string> {
  /** Rótulo visível, que também nomeia o grupo para o leitor de tela. */
  label: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
  /** `kid` empilha opções altas, com a área de toque da criança (64 px). */
  size?: 'md' | 'kid';
}

/** Escolha única (Rotininha.Segmented): um grupo de rádios, cada opção com estado marcado para o leitor de tela. */
export function Segmented<Value extends string>({ label, options, value, onChange, disabled = false, size = 'md' }: SegmentedProps<Value>) {
  const styles = useThemedStyles(createStyles);
  const kid = size === 'kid';

  return (
    <View style={styles.box}>
      <Text style={styles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {label}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, kid && styles.kidTrack]}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={() => {
                if (!checked) onChange(option.value);
              }}
              style={[styles.option, kid && styles.kidOption, checked && styles.checked, disabled && styles.disabled]}
            >
              {option.leading ? <View importantForAccessibility="no-hide-descendants">{option.leading}</View> : null}
              <Text style={[styles.text, kid && styles.kidText, checked && styles.checkedText]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    box: { gap: t.spacing['space-2'] },
    label: { ...t.text.label, color: t.colors.ink },
    track: {
      flexDirection: 'row',
      gap: t.spacing['space-1'],
      padding: t.spacing['space-1'],
      borderWidth: strokeWidth(t),
      borderColor: t.colors['line-strong'],
      borderRadius: t.radius['radius-md'],
      backgroundColor: t.colors['surface-sunken'],
    },
    kidTrack: { flexDirection: 'column', gap: t.spacing['space-2'], padding: 0, borderWidth: 0, backgroundColor: 'transparent' },
    option: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.spacing['space-2'],
      minHeight: t.size['target-min'] - t.spacing['space-1'],
      paddingHorizontal: t.spacing['space-3'],
      borderRadius: t.radius['radius-md'] - t.spacing['space-1'],
    },
    kidOption: {
      justifyContent: 'flex-start',
      minHeight: t.size['target-kid'],
      paddingHorizontal: t.spacing['space-4'],
      borderRadius: t.radius['radius-lg'],
      borderWidth: strokeWidth(t),
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
    },
    checked: { backgroundColor: t.colors['primary-soft'], borderColor: t.colors.primary },
    disabled: { opacity: DISABLED_OPACITY },
    text: { ...t.text.label, color: t.colors.ink, textAlign: 'center' },
    kidText: { ...t.text['body-lg'], textAlign: 'left' },
    checkedText: { color: t.colors['primary-ink'] },
  });
}
