import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { MyDayResponse } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Card, Notice, useSimpleMode, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { GREETINGS, isDone } from '../../../entities/occurrence/index.ts';
import { SeedBalance } from '../../../entities/seeds/index.ts';
import { ChoicePicker } from '../../../features/choose-task/index.ts';
import { errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { AppHeader } from '../../../widgets/app-header/index.ts';
import { DayTimeline } from '../../../widgets/day-timeline/index.ts';
import { FeaturedActivity } from '../../../widgets/featured-activity/index.ts';
import { formatDayLabel, useMyDay } from '../model/use-my-day.ts';

/**
 * "Meu dia" da Criança (RF11, RF13): saldo, a atividade de agora, o "Eu escolho" e a linha do tempo.
 * No modo simples (ADR-0033), uma ação por tela: só a atividade de agora (ou a escolha da vez) e "Ver o dia todo".
 */
export function MyDayPage() {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const router = useRouter();
  const { me } = useAccess();
  const { data: day, error, loading, refreshing, refresh, replace } = useMyDay();
  const [actionError, setActionError] = useState<string | null>(null);

  const onUpdated = (next: MyDayResponse) => {
    setActionError(null);
    replace(next);
  };
  const name = me?.user.name ?? '';
  const title = day ? `${GREETINGS[day.currentPeriod]}${name ? `, ${name}` : ''}` : 'Meu dia';

  return (
    <View style={styles.page}>
      <AppHeader title={title} subtitle={day ? formatDayLabel(day.date) : undefined} trailing={day ? <SeedBalance seeds={day.seedBalance} /> : null} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={theme.colors.primary} />}
      >
        {loading && !day ? <ActivityIndicator accessibilityLabel="Abrindo o seu dia" color={theme.colors.primary} /> : null}
        {error && !day ? (
          <View style={styles.section}>
            <Notice tone="danger" title="Não deu para abrir o seu dia">
              {errorMessage(error)}
            </Notice>
            <Button variant="secondary" onPress={() => void refresh()}>
              Tentar de novo
            </Button>
          </View>
        ) : null}
        {day ? <DayContent day={day} onUpdated={onUpdated} actionError={actionError} onError={setActionError} /> : null}
        {/* Trocar de criança ou abrir a área do Responsável passa sempre pelo login dele (ADR-0017). */}
        <Button variant="quiet" size="sm" onPress={() => router.push('/responsavel/entrar')}>
          Sou responsável
        </Button>
      </ScrollView>
    </View>
  );
}

interface DayContentProps {
  day: MyDayResponse;
  onUpdated: (day: MyDayResponse) => void;
  actionError: string | null;
  onError: (message: string) => void;
}

function DayContent({ day, onUpdated, actionError, onError }: DayContentProps) {
  const styles = useThemedStyles(createStyles);
  const simpleMode = useSimpleMode();
  const [showAll, setShowAll] = useState(false);
  const featured = day.items.find((item) => item.occurrenceId === day.featuredOccurrenceId) ?? null;
  const nothingToday = day.items.length === 0 && day.pendingChoices.length === 0;
  const allDone = day.items.length > 0 && day.items.every(isDone);
  const simple = simpleMode && !showAll;
  // No modo simples, a escolha pendente só aparece quando não há atividade de agora (uma ação por vez).
  const choices = simple ? (featured ? [] : day.pendingChoices.slice(0, 1)) : day.pendingChoices;
  const hiddenSomething = simple && (day.items.length > 0 || day.pendingChoices.length > choices.length);

  return (
    <>
      {featured ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Agora
          </Text>
          <FeaturedActivity item={featured} />
        </View>
      ) : null}
      {nothingToday ? (
        <Notice tone="info" title="Seu dia está livre">
          Ainda não há tarefas para hoje. Puxe a tela para baixo para ver se chegou alguma.
        </Notice>
      ) : null}
      {allDone && day.pendingChoices.length === 0 ? (
        <Notice tone="success" title="Você fez tudo de hoje">
          Pode descansar. Amanhã tem mais.
        </Notice>
      ) : null}

      {choices.map((choice) => (
        <Card key={choice.choiceId} style={styles.choice}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Eu escolho
          </Text>
          <ChoicePicker choice={choice} onChosen={onUpdated} />
        </Card>
      ))}

      {hiddenSomething ? (
        <Button variant="secondary" block onPress={() => setShowAll(true)}>
          Ver o dia todo
        </Button>
      ) : null}
      {simpleMode && showAll ? (
        <Button variant="quiet" size="sm" onPress={() => setShowAll(false)}>
          Ver só o agora
        </Button>
      ) : null}

      {!simple && day.items.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Seu dia
          </Text>
          {actionError ? <Notice tone="attention">{actionError}</Notice> : null}
          <DayTimeline
            items={day.items}
            currentPeriod={day.currentPeriod}
            featuredOccurrenceId={day.featuredOccurrenceId}
            onReordered={onUpdated}
            onError={onError}
          />
        </View>
      ) : null}
    </>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: t.colors.bg },
    content: { gap: t.spacing['space-5'], paddingHorizontal: t.spacing['space-4'], paddingBottom: t.spacing['space-6'] },
    section: { gap: t.spacing['space-3'] },
    sectionTitle: { ...t.text['title-2'], color: t.colors.ink },
    choice: { gap: t.spacing['space-3'] },
  });
}
