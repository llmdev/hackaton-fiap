import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MyDayResponse, PendingChoiceDto } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Icon, Notice, OptionCard, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { PERIOD_TONES, seedsLabel, taskIcon } from '../../../entities/occurrence/index.ts';
import { api, errorMessage } from '../../../shared/api/index.ts';

const QUESTION: Record<PendingChoiceDto['period'], string> = {
  morning: 'O que você quer fazer de manhã?',
  afternoon: 'O que você quer fazer à tarde?',
  evening: 'O que você quer fazer à noite?',
};

export interface ChoicePickerProps {
  choice: PendingChoiceDto;
  /** O dia já com a Tarefa escolhida, como o servidor devolveu. */
  onChosen: (day: MyDayResponse) => void;
}

/**
 * "Eu escolho" (RF13): a criança marca uma das opções e confirma. Marcar não grava nada; só o botão grava,
 * porque a escolha do período não muda depois (CA-001-19).
 */
export function ChoicePicker({ choice, onChosen }: ChoicePickerProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tone = PERIOD_TONES[choice.period];
  const question = QUESTION[choice.period];
  const chosen = choice.options.find((option) => option.taskId === selected);

  async function confirm() {
    if (!chosen) return;
    setSaving(true);
    setError(null);
    try {
      onChosen(await api.chooseMyTask(choice.choiceId, chosen.taskId));
    } catch (caught) {
      setError(errorMessage(caught));
      setSaving(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.question}>
        {question}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={question} style={styles.options}>
        {choice.options.map((option) => (
          <OptionCard
            key={option.taskId}
            label={option.title}
            detail={seedsLabel(option.seeds)}
            icon={<Icon name={taskIcon(option.icon)} size="lg" color={theme.colors[`${tone}-ink`]} />}
            selected={option.taskId === selected}
            disabled={saving}
            onPress={() => setSelected(option.taskId)}
          />
        ))}
      </View>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Button size="kid" block disabled={!chosen || saving} onPress={() => void confirm()}>
        {chosen ? `Escolher ${chosen.title}` : 'Toque em uma opção'}
      </Button>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    panel: { gap: t.spacing['space-3'] },
    question: { ...t.text['title-3'], color: t.colors.ink },
    options: { flexDirection: 'row', gap: t.spacing['space-3'] },
  });
}
