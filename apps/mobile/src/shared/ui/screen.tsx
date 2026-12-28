import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useThemedStyles } from '@rotininha/ui-mobile';

/** Moldura das telas de acesso: fundo do tema, área segura e rolagem quando o teclado aparece. */
export function Screen({ children, contentStyle }: { children: ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.page}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingTop: insets.top + styles.content.paddingTop, paddingBottom: insets.bottom + styles.content.paddingBottom }, contentStyle]}
    >
      {children}
    </ScrollView>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.colors.bg },
    content: { flexGrow: 1, gap: t.spacing['space-5'], paddingHorizontal: t.spacing['space-5'], paddingTop: t.spacing['space-6'], paddingBottom: t.spacing['space-5'] },
  });
}
