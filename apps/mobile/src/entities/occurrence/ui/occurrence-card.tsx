import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DayItemDto } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Card, Icon, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { PERIOD_TONES } from '../model/period-labels.ts';
import { isDone, scheduleLabel, seedsLabel, statusViews, taskIcon } from '../model/status-view.ts';
import { StatusTags } from './status-tags.tsx';

export interface OccurrenceCardProps {
  item: DayItemDto;
  /** É a atividade de agora (o destaque): borda forte, como o item atual da linha do tempo do DS. */
  current?: boolean;
  /** Controles à direita (ex.: subir e descer). */
  trailing?: ReactNode;
}

/** Rótulo único do cartão para leitores de tela: título, horário, sementes e estado, nessa ordem. */
export function occurrenceSummary(item: DayItemDto): string {
  return [item.title, scheduleLabel(item.schedule), seedsLabel(item.seeds), ...statusViews(item).map((view) => view.label)]
    .filter(Boolean)
    .join(', ');
}

/** Um item da linha do tempo do "Meu dia": ícone do período, título, horário, sementes e estado. */
export function OccurrenceCard({ item, current = false, trailing }: OccurrenceCardProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const tone = PERIOD_TONES[item.period];
  const schedule = scheduleLabel(item.schedule);
  const done = isDone(item);

  return (
    <Card emphasis={current ? 'current' : 'none'} style={styles.card}>
      <View accessible accessibilityLabel={occurrenceSummary(item)} style={styles.main}>
        <View style={[styles.iconTile, { backgroundColor: theme.colors[`${tone}-soft`] }]}>
          <Icon name={done ? 'check' : taskIcon(item.icon)} size="lg" color={theme.colors[`${tone}-ink`]} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, current && styles.currentTitle, done && styles.doneTitle]}>{item.title}</Text>
          <View style={styles.meta} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {schedule ? <Text style={styles.metaText}>{schedule}</Text> : null}
            <Text style={styles.metaText}>{seedsLabel(item.seeds)}</Text>
          </View>
          <StatusTags views={statusViews(item)} />
        </View>
      </View>
      {trailing}
    </Card>
  );
}

function createStyles(t: NativeTheme) {
  const tile = t.size['icon-lg'] + t.spacing['space-4'];
  return StyleSheet.create({
    card: { flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'], paddingVertical: t.spacing['space-3'] },
    main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'] },
    iconTile: { width: tile, height: tile, borderRadius: t.radius['radius-md'], alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, gap: t.spacing['space-1'] },
    title: { ...t.text['title-3'], color: t.colors.ink },
    currentTitle: { color: t.colors['primary-ink'] },
    doneTitle: { color: t.colors['ink-muted'] },
    meta: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing['space-3'] },
    metaText: { ...t.text.caption, color: t.colors['ink-muted'] },
  });
}
