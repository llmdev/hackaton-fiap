import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useReduceMotion } from '../accessibility/use-reduce-motion.ts';
import { Button } from '../button/button.tsx';
import { SCRIM_OPACITY } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  /** Nome da gaveta para leitores de tela (ex.: "Menu"). */
  accessibilityLabel: string;
  /** Marca no topo da gaveta, ao lado do botão de fechar. */
  brand?: ReactNode;
  /** Rodapé, preso embaixo (ex.: "Trocar de criança"). */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Gaveta lateral sobre um véu escuro. Fecha pelo botão "Fechar", ao tocar no véu, no "voltar" do Android
 * e no gesto de escape do VoiceOver. O véu fica fora do leitor de tela: quem usa leitor fecha pelo botão.
 * Sem animação quando o aparelho pede menos movimento.
 */
export function Drawer({ open, onClose, accessibilityLabel, brand, footer, children }: DrawerProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  return (
    <Modal
      visible={open}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.root}>
        <Pressable testID="drawer-scrim" accessible={false} onPress={onClose} style={styles.scrim} />
        <View
          accessibilityLabel={accessibilityLabel}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[styles.panel, { paddingTop: insets.top + styles.panel.paddingTop, paddingBottom: insets.bottom + styles.panel.paddingBottom }]}
        >
          <View style={styles.header}>
            <View style={styles.brand}>{brand}</View>
            <Button variant="quiet" size="sm" onPress={onClose} accessibilityLabel="Fechar menu">
              Fechar
            </Button>
          </View>
          <View style={styles.items}>{children}</View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    root: { flex: 1, flexDirection: 'row' },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: t.colors.ink, opacity: SCRIM_OPACITY },
    panel: {
      width: '84%',
      // Largura máxima de cinco áreas de toque da criança (320 px): cabe o maior rótulo sem cobrir a tela toda.
      maxWidth: t.size['target-kid'] * 5,
      paddingTop: t.spacing['space-5'],
      paddingBottom: t.spacing['space-5'],
      paddingHorizontal: t.spacing['space-3'],
      backgroundColor: t.colors.surface,
      boxShadow: t.shadows['shadow-2'],
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: t.spacing['space-2'],
      paddingBottom: t.spacing['space-4'],
    },
    brand: { flexShrink: 1 },
    items: { gap: t.spacing['space-1'] },
    footer: { marginTop: 'auto' },
  });
}
