import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY, strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'kid';

export interface ButtonProps {
  children: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `kid` é a área de toque da criança (64 px); `md`, a mínima (48 px). */
  size?: ButtonSize;
  /** Ocupa toda a largura disponível. */
  block?: boolean;
  disabled?: boolean;
  /** Ícone antes do texto. */
  icon?: ReactNode;
  /** Rótulo para leitores de tela, quando o texto visível não basta. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Botão do design system Rotininha (componente de referência `Button`). */
export function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  block = false,
  disabled = false,
  icon,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        styles[size],
        block && styles.block,
        pressed && !disabled && styles.pressed,
        pressed && !disabled && variant !== 'primary' && styles.pressedSoft,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
      <Text style={[styles.text, styles[`${variant}Text`], size === 'kid' && styles.kidText]}>{children}</Text>
    </Pressable>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
      gap: t.spacing['space-2'],
      borderRadius: t.radius['radius-md'],
      borderWidth: strokeWidth(t),
      borderColor: 'transparent',
    },
    primary: { backgroundColor: t.colors.primary },
    secondary: { backgroundColor: t.colors.surface, borderColor: t.colors.primary },
    quiet: { backgroundColor: 'transparent' },
    // Altura `sm` = área mínima menos um passo de espaço (40 px), como no DS.
    sm: { minHeight: t.size['target-min'] - t.spacing['space-2'], paddingHorizontal: t.spacing['space-4'] },
    md: { minHeight: t.size['target-min'], paddingHorizontal: t.spacing['space-5'] },
    kid: { minHeight: t.size['target-kid'], paddingHorizontal: t.spacing['space-6'], borderRadius: t.radius['radius-lg'] },
    block: { alignSelf: 'stretch' },
    pressed: { transform: [{ scale: 0.98 }] },
    pressedSoft: { backgroundColor: t.colors['surface-sunken'] },
    disabled: { opacity: DISABLED_OPACITY },
    text: { ...t.text.label, textAlign: 'center' },
    primaryText: { color: t.colors['on-primary'] },
    secondaryText: { color: t.colors.primary },
    quietText: { color: t.colors.ink },
    kidText: { fontSize: t.text['body-lg'].fontSize, lineHeight: t.text['body-lg'].lineHeight },
  });
}
