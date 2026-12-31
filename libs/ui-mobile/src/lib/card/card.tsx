import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export type CardEmphasis = 'none' | 'current' | 'featured';

export interface CardProps {
  children: ReactNode;
  /**
   * `none`: cartão comum da lista. `current`: o item de agora na linha do tempo (borda forte e fundo suave).
   * `featured`: a atividade em destaque, maior e com sombra.
   */
  emphasis?: CardEmphasis;
  style?: StyleProp<ViewStyle>;
}

/** Cartão do design system (base do `TaskCard`): superfície, borda fina e cantos grandes. */
export function Card({ children, emphasis = 'none', style }: CardProps) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.base, emphasis !== 'none' && styles[emphasis], style]}>{children}</View>;
}

function createStyles(t: NativeTheme) {
  // Borda de destaque do DS: 3 px, um traço e meio.
  const strong = strokeWidth(t) * 1.5;
  return StyleSheet.create({
    base: {
      gap: t.spacing['space-3'],
      padding: t.spacing['space-4'],
      borderRadius: t.radius['radius-lg'],
      borderWidth: strokeWidth(t) * 0.75,
      borderColor: t.colors.line,
      backgroundColor: t.colors.surface,
      boxShadow: t.shadows['shadow-1'],
    },
    current: { borderWidth: strong, borderColor: t.colors.primary, backgroundColor: t.colors['primary-soft'] },
    featured: {
      padding: t.spacing['space-5'],
      borderRadius: t.radius['radius-xl'],
      borderWidth: strong,
      borderColor: t.colors.primary,
      boxShadow: t.shadows['shadow-2'],
    },
  });
}
