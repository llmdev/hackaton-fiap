import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth, useThemedStyles } from '@rotininha/ui-mobile';
import type { StatusView } from '../model/status-view.ts';

/** Etiquetas de estado do item (componente `StatusTag` do DS). Decorativas: o texto entra no rótulo do cartão. */
export function StatusTags({ views }: { views: readonly StatusView[] }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {views.map((view) => (
        <View key={view.label} style={[styles.tag, styles[view.tone]]}>
          <Text style={[styles.text, styles[`${view.tone}Ink`]]}>{view.label}</Text>
        </View>
      ))}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing['space-2'] },
    tag: {
      paddingVertical: t.spacing['space-1'] / 2,
      paddingHorizontal: t.spacing['space-2'],
      borderRadius: t.radius['radius-sm'],
      borderWidth: strokeWidth(t) * 0.75,
    },
    text: { ...t.text.caption },
    pending: { borderColor: t.colors['ink-muted'], backgroundColor: t.colors.surface },
    pendingInk: { color: t.colors['ink-muted'] },
    active: { borderColor: t.colors['primary-ink'], backgroundColor: t.colors['primary-soft'] },
    activeInk: { color: t.colors['primary-ink'] },
    waiting: { borderColor: t.colors.attention, backgroundColor: t.colors['attention-soft'] },
    waitingInk: { color: t.colors.attention },
    done: { borderColor: t.colors.success, backgroundColor: t.colors['success-soft'] },
    doneInk: { color: t.colors.success },
    neutral: { borderColor: t.colors['ink-muted'], borderStyle: 'dashed', backgroundColor: t.colors['surface-sunken'] },
    neutralInk: { color: t.colors['ink-muted'] },
    late: { borderColor: t.colors.attention, backgroundColor: t.colors['attention-soft'] },
    lateInk: { color: t.colors.attention },
  });
}
