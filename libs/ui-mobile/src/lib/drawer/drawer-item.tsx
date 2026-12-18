import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export interface DrawerItemProps {
  label: string;
  onPress: () => void;
  /** Ícone antes do rótulo. */
  icon?: ReactNode;
  /** Item da tela aberta agora. */
  current?: boolean;
  /** Contador de novidades; some quando é 0. */
  badge?: number;
  /** Destino que ainda não existe: aparece apagado, com o aviso "Em breve", e não responde ao toque. */
  comingSoon?: boolean;
}

/** Item da gaveta de navegação, com a área de toque da criança (64 px). */
export function DrawerItem({ label, onPress, icon, current = false, badge = 0, comingSoon = false }: DrawerItemProps) {
  const styles = useThemedStyles(createStyles);
  const accessibilityLabel = [label, comingSoon && 'em breve', badge > 0 && `${badge} novos`].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: current, disabled: comingSoon }}
      disabled={comingSoon}
      onPress={onPress}
      style={({ pressed }) => [styles.item, current && styles.current, pressed && !current && styles.pressed]}
    >
      {icon ? <View importantForAccessibility="no-hide-descendants">{icon}</View> : null}
      <Text style={[styles.label, current && styles.currentLabel, comingSoon && styles.mutedLabel]} numberOfLines={1}>
        {label}
      </Text>
      {comingSoon ? (
        <View style={styles.soon} importantForAccessibility="no-hide-descendants">
          <Text style={styles.soonText}>Em breve</Text>
        </View>
      ) : null}
      {!comingSoon && badge > 0 ? (
        <View style={styles.badge} importantForAccessibility="no-hide-descendants">
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function createStyles(t: NativeTheme) {
  const labelText = { ...t.text.label, fontSize: t.text['body-lg'].fontSize, lineHeight: t.text['body-lg'].lineHeight };
  return StyleSheet.create({
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing['space-3'],
      minHeight: t.size['target-kid'],
      paddingHorizontal: t.spacing['space-3'],
      borderRadius: t.radius['radius-md'],
    },
    current: { backgroundColor: t.colors['primary-soft'] },
    pressed: { backgroundColor: t.colors['surface-sunken'] },
    label: { ...labelText, flexShrink: 1, color: t.colors.ink },
    currentLabel: { color: t.colors['primary-ink'] },
    mutedLabel: { color: t.colors['ink-muted'] },
    soon: {
      marginLeft: 'auto',
      paddingHorizontal: t.spacing['space-2'],
      borderRadius: t.radius['radius-sm'],
      backgroundColor: t.colors['surface-sunken'],
    },
    soonText: { ...t.text.caption, color: t.colors['ink-muted'] },
    badge: {
      marginLeft: 'auto',
      minWidth: t.size['icon-md'],
      paddingHorizontal: t.spacing['space-2'],
      borderRadius: t.radius['radius-pill'],
      backgroundColor: t.colors.primary,
    },
    badgeText: { ...t.text.caption, color: t.colors['on-primary'], textAlign: 'center' },
  });
}
