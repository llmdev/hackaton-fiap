import { StyleSheet, Text, View } from 'react-native';
import type { DayItemDto } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Card, Icon, Notice, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { PERIOD_TONES, StatusTags, occurrenceSummary, scheduleLabel, seedsLabel, statusViews, taskIcon } from '../../../entities/occurrence/index.ts';

/**
 * A atividade em destaque do "Meu dia" (RF11): uma por vez, com ícone grande. Só mostra; os botões
 * Começar e Terminei chegam com as próximas issues (#19, #20).
 */
export function FeaturedActivity({ item }: { item: DayItemDto }) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const tone = PERIOD_TONES[item.period];
  const schedule = scheduleLabel(item.schedule);
  const steps = item.steps.length;

  return (
    <Card emphasis="featured" style={styles.card}>
      <View accessible accessibilityLabel={`Agora: ${occurrenceSummary(item)}`} style={styles.content}>
        <View style={[styles.iconTile, { backgroundColor: theme.colors[`${tone}-soft`] }]}>
          <Icon name={taskIcon(item.icon)} size="xl" color={theme.colors[`${tone}-ink`]} />
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <View style={styles.meta} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {schedule ? <Text style={styles.metaText}>{schedule}</Text> : null}
          <Text style={styles.metaText}>{seedsLabel(item.seeds)}</Text>
          {steps > 0 ? <Text style={styles.metaText}>{steps === 1 ? '1 etapa' : `${steps} etapas`}</Text> : null}
        </View>
        <StatusTags views={statusViews(item)} />
      </View>
      {item.reviewComment ? <Notice tone="info" title="Recado para revisar">{item.reviewComment}</Notice> : null}
    </Card>
  );
}

function createStyles(t: NativeTheme) {
  const tile = t.size['icon-xl'] + t.spacing['space-6'];
  return StyleSheet.create({
    card: { gap: t.spacing['space-4'] },
    content: { alignItems: 'center', gap: t.spacing['space-3'] },
    iconTile: { width: tile, height: tile, borderRadius: t.radius['radius-xl'], alignItems: 'center', justifyContent: 'center' },
    title: { ...t.text['title-1'], color: t.colors.ink, textAlign: 'center' },
    meta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.spacing['space-3'] },
    metaText: { ...t.text.label, color: t.colors['ink-muted'] },
  });
}
