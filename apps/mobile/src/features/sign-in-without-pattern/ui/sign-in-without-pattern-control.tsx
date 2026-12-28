import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Notice, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { api, errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';

export interface SignInWithoutPatternControlProps {
  childId: string;
  nickname: string;
  enabled: boolean;
  onChanged: () => void;
  /** Depois de entrar como a Criança, o app vai para o dia dela. */
  onSignedIn: () => void;
}

/**
 * "Entrar sem desenho" (ADR-0017, regra 7): preferência de acessibilidade da Criança. Com ela ligada,
 * o Responsável entra como a Criança neste aparelho, e o app passa a guardar só a sessão dela.
 */
export function SignInWithoutPatternControl({ childId, nickname, enabled, onChanged, onSignedIn }: SignInWithoutPatternControlProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const { signInWithoutPattern } = useAccess();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, after: () => void) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
      after();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Text style={styles.label}>Entrar sem desenho</Text>
        <Switch
          accessibilityLabel={`Entrar sem desenho para ${nickname}`}
          value={enabled}
          disabled={busy}
          onValueChange={(value) => run(() => api.setSignInWithoutPattern(childId, value), onChanged)}
          trackColor={{ false: theme.colors['line-strong'], true: theme.colors.primary }}
          thumbColor={theme.colors.surface}
        />
      </View>
      {enabled ? (
        <Button variant="secondary" size="sm" disabled={busy} onPress={() => run(() => signInWithoutPattern(childId), onSignedIn)}>
          {`Entrar como ${nickname}`}
        </Button>
      ) : null}
      {problem ? <Notice tone="danger">{problem}</Notice> : null}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    box: { gap: t.spacing['space-2'] },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing['space-3'], minHeight: t.size['target-min'] },
    label: { ...t.text.body, color: t.colors.ink, flex: 1 },
  });
}
