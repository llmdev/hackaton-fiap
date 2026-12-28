import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Notice, PatternGrid, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { api, errorMessage } from '../../../shared/api/index.ts';
import { afterDrawing, initialPatternSetup, stepText, type PatternSetupState } from '../model/pattern-setup.ts';

export interface PatternSetupProps {
  childId: string;
  nickname: string;
  onDone: () => void;
}

/** Cadastrar ou redefinir o Padrão de desenho, feito pelo Responsável junto com a Criança (ADR-0017). */
export function PatternSetup({ childId, nickname, onDone }: PatternSetupProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [state, setState] = useState<PatternSetupState>(initialPatternSetup);
  const [problem, setProblem] = useState<string | null>(null);
  const size = Math.min(width - theme.spacing['space-5'] * 2, theme.size['target-kid'] * 5);

  async function drawn(points: number[]) {
    const next = afterDrawing(state, points);
    setState(next);
    setProblem(null);
    if (!next.save) return;
    try {
      await api.setChildPattern(childId, next.save);
      setState({ step: 'saved', first: null });
    } catch (error) {
      setProblem(errorMessage(error));
      setState(initialPatternSetup);
    }
  }

  const status = state.step === 'saved' ? 'success' : state.step === 'mismatch' ? 'retry' : 'idle';
  return (
    <View style={styles.box}>
      <Text accessibilityLiveRegion="polite" style={styles.step}>
        {stepText(state.step, nickname)}
      </Text>
      {problem ? <Notice tone="danger">{problem}</Notice> : null}
      <PatternGrid
        key={state.step}
        size={size}
        status={state.step === 'saving' ? 'locked' : status}
        onComplete={drawn}
        onTooShort={() => setProblem('Ligue pelo menos 4 pontos.')}
        accessibilityLabel={`Grade para desenhar o caminho de ${nickname}`}
      />
      {state.step === 'saved' ? (
        <Button onPress={onDone} block>
          Pronto
        </Button>
      ) : null}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    box: { alignItems: 'center', gap: t.spacing['space-4'] },
    step: { ...t.text['body-lg'], color: t.colors['ink-muted'], textAlign: 'center' },
  });
}
