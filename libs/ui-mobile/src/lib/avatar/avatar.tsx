import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export type AvatarTone = 'manha' | 'tarde' | 'noite';

export interface AvatarProps {
  name: string;
  tone: AvatarTone;
  /** Lado em pixels. */
  size: number;
}

/** Avatar do design system: a inicial do apelido sobre o tom suave do período (manhã, tarde, noite). */
export function Avatar({ name, tone, size }: AvatarProps) {
  const styles = useThemedStyles(createStyles);
  const initial = name.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?';
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.circle, styles[tone], { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[styles.initial, styles[`${tone}Ink`], { fontSize: size * 0.42, lineHeight: size * 0.5 }]}>{initial}</Text>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    circle: { alignItems: 'center', justifyContent: 'center' },
    manha: { backgroundColor: t.colors['manha-soft'] },
    tarde: { backgroundColor: t.colors['tarde-soft'] },
    noite: { backgroundColor: t.colors['noite-soft'] },
    initial: { fontFamily: t.text['title-1'].fontFamily },
    manhaInk: { color: t.colors['manha-ink'] },
    tardeInk: { color: t.colors['tarde-ink'] },
    noiteInk: { color: t.colors['noite-ink'] },
  });
}
