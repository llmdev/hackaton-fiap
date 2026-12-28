import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';

export type NoticeTone = 'info' | 'success' | 'attention' | 'danger';

export interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: ReactNode;
}

/** Aviso do design system (componente `Notice`): fundo suave do tom, título forte e texto. */
export function Notice({ tone = 'info', title, children }: NoticeProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View
      accessible
      accessibilityRole={tone === 'danger' ? 'alert' : 'summary'}
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'}
      style={[styles.box, styles[tone]]}
    >
      {title ? <Text style={[styles.title, styles[`${tone}Ink`]]}>{title}</Text> : null}
      {typeof children === 'string' ? <Text style={styles.body}>{children}</Text> : children}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    box: { gap: t.spacing['space-1'], padding: t.spacing['space-4'], borderRadius: t.radius['radius-lg'], borderWidth: strokeWidth(t) },
    info: { backgroundColor: t.colors['info-soft'], borderColor: t.colors.info },
    success: { backgroundColor: t.colors['success-soft'], borderColor: t.colors.success },
    attention: { backgroundColor: t.colors['attention-soft'], borderColor: t.colors.attention },
    danger: { backgroundColor: t.colors['danger-soft'], borderColor: t.colors.danger },
    title: { ...t.text.label },
    infoInk: { color: t.colors.info },
    successInk: { color: t.colors.success },
    attentionInk: { color: t.colors.attention },
    dangerInk: { color: t.colors.danger },
    body: { ...t.text.body, color: t.colors.ink },
  });
}
