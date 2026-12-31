import { StyleSheet, Text, View } from 'react-native';
import type { DayItemDto, MyDayResponse } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Icon, strokeWidth, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { OccurrenceCard, PERIOD_LABELS, PERIOD_ORDER, PERIOD_TONES, isDone, type Period } from '../../../entities/occurrence/index.ts';
import { ReorderControls, reorderVisibility } from '../../../features/reorder-task/index.ts';

export interface DayTimelineProps {
  items: readonly DayItemDto[];
  currentPeriod: Period;
  featuredOccurrenceId: string | null;
  onReordered: (day: MyDayResponse) => void;
  onError: (message: string) => void;
}

const PERIOD_ICONS = { morning: 'manha', afternoon: 'tarde', evening: 'noite' } as const;

/** Linha do tempo do "Meu dia" (RF11): manhã, tarde e noite, com o item de agora marcado. */
export function DayTimeline({ items, currentPeriod, featuredOccurrenceId, onReordered, onError }: DayTimelineProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();

  return (
    <View style={styles.timeline}>
      {PERIOD_ORDER.map((period) => {
        const tone = PERIOD_TONES[period];
        const periodItems = items.filter((item) => item.period === period);
        const done = periodItems.filter(isDone).length;
        const isNow = period === currentPeriod;
        return (
          <View key={period} style={styles.period}>
            <View style={styles.head}>
              <View style={[styles.periodNode, { backgroundColor: theme.colors[tone] }]}>
                <Icon name={PERIOD_ICONS[period]} size="md" color={period === 'evening' ? theme.colors.surface : theme.colors.ink} />
              </View>
              <Text accessibilityRole="header" style={styles.periodName}>
                {PERIOD_LABELS[period]}
              </Text>
              {isNow ? (
                <View style={styles.nowPill}>
                  <Text style={styles.nowText}>Agora</Text>
                </View>
              ) : null}
              {periodItems.length > 0 ? (
                <Text style={styles.count}>
                  {done} de {periodItems.length} {periodItems.length === 1 ? 'feita' : 'feitas'}
                </Text>
              ) : null}
            </View>
            {periodItems.length === 0 ? (
              <Text style={styles.empty}>Nada marcado para este período.</Text>
            ) : (
              <View style={styles.list}>
                <View style={styles.rail} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
                {periodItems.map((item) => {
                  const current = item.occurrenceId === featuredOccurrenceId;
                  return (
                    <View key={item.occurrenceId} style={styles.row}>
                      <View style={styles.nodeColumn} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                        <View style={[styles.node, isDone(item) && styles.nodeDone, current && styles.nodeNow]} />
                      </View>
                      <View style={styles.cardColumn}>
                        <OccurrenceCard
                          item={item}
                          current={current}
                          trailing={
                            <ReorderControls
                              taskId={item.taskId}
                              title={item.title}
                              visibility={reorderVisibility(items, item.occurrenceId)}
                              onReordered={onReordered}
                              onError={onError}
                            />
                          }
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  const node = t.spacing['space-4'];
  const rail = t.spacing['space-6'];
  const periodNode = t.size['icon-md'] + t.spacing['space-3'];
  return StyleSheet.create({
    timeline: { gap: t.spacing['space-4'] },
    period: { gap: t.spacing['space-2'] },
    head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'], paddingVertical: t.spacing['space-1'] },
    periodNode: {
      width: periodNode,
      height: periodNode,
      marginHorizontal: (rail - periodNode) / 2,
      borderRadius: periodNode / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    periodName: { ...t.text['title-2'], color: t.colors.ink },
    nowPill: {
      paddingHorizontal: t.spacing['space-2'],
      paddingVertical: t.spacing['space-1'] / 2,
      borderRadius: t.radius['radius-pill'],
      backgroundColor: t.colors.ink,
    },
    nowText: { ...t.text.caption, color: t.colors.bg },
    count: { ...t.text.caption, marginLeft: 'auto', color: t.colors['ink-muted'] },
    empty: { ...t.text.body, marginLeft: rail + t.spacing['space-3'], color: t.colors['ink-muted'] },
    list: { gap: t.spacing['space-2'] },
    rail: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: rail / 2 - strokeWidth(t) * 0.75,
      width: strokeWidth(t) * 1.5,
      borderRadius: strokeWidth(t),
      backgroundColor: t.colors.line,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'] },
    nodeColumn: { width: rail, alignItems: 'center' },
    node: {
      width: node,
      height: node,
      borderRadius: node / 2,
      borderWidth: strokeWidth(t) * 1.5,
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
    },
    nodeDone: { borderColor: t.colors.success, backgroundColor: t.colors.success },
    nodeNow: { borderColor: t.colors.primary, backgroundColor: t.colors.primary },
    cardColumn: { flex: 1, minWidth: 0 },
  });
}
