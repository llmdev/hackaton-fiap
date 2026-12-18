import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export interface MenuButtonProps {
  onPress: () => void;
  /** Se o menu que este botão abre está aberto. */
  expanded: boolean;
  /** Quantidade de avisos novos dentro do menu; some quando é 0. */
  badge?: number;
  accessibilityLabel?: string;
}

/** Botão hambúrguer do cabeçalho: pílula com três barras e, se houver, um contador de avisos. */
export function MenuButton({ onPress, expanded, badge = 0, accessibilityLabel = 'Abrir menu' }: MenuButtonProps) {
  const styles = useThemedStyles(createStyles);
  const label = badge > 0 ? `${accessibilityLabel}, ${badge} ${badge === 1 ? 'aviso novo' : 'avisos novos'}` : accessibilityLabel;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={styles.bars} importantForAccessibility="no-hide-descendants">
        <View style={styles.bar} />
        <View style={styles.bar} />
        <View style={styles.bar} />
      </View>
      {badge > 0 ? (
        <View style={styles.badge} importantForAccessibility="no-hide-descendants">
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    button: {
      minWidth: t.size['target-min'],
      minHeight: t.size['target-min'],
      paddingHorizontal: t.spacing['space-3'],
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: t.radius['radius-pill'],
      backgroundColor: t.colors.surface,
      boxShadow: t.shadows['shadow-1'],
    },
    pressed: { backgroundColor: t.colors['surface-sunken'] },
    bars: { gap: t.spacing['space-1'] },
    // Barras com a largura de um ícone pequeno e a espessura de um traço.
    bar: {
      width: t.size['icon-sm'],
      height: strokeWidth(t),
      borderRadius: strokeWidth(t),
      backgroundColor: t.colors.ink,
    },
    badge: {
      position: 'absolute',
      top: -t.spacing['space-1'],
      right: -t.spacing['space-1'],
      minWidth: t.size['icon-sm'],
      paddingHorizontal: t.spacing['space-1'],
      borderRadius: t.radius['radius-pill'],
      backgroundColor: t.colors.primary,
    },
    badgeText: { ...t.text.caption, color: t.colors['on-primary'], textAlign: 'center' },
  });
}
