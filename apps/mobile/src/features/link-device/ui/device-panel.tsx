import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Notice, strokeWidth, useThemedStyles } from '@rotininha/ui-mobile';
import { errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';

/** "Este celular": ligar à Família do Responsável logado, ou desligar (ADR-0017, regra 4). */
export function DevicePanel({ familyName }: { familyName: string }) {
  const styles = useThemedStyles(createStyles);
  const { deviceLinked, linkDevice, unlinkDevice } = useAccess();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>
        Este celular
      </Text>
      {deviceLinked ? (
        <>
          <Text style={styles.strong}>Ligado à {familyName}</Text>
          <Text style={styles.muted}>As crianças entram aqui com o desenho, sem e-mail nem senha.</Text>
          <Button variant="quiet" size="sm" onPress={() => run(unlinkDevice)} disabled={busy}>
            Desligar este celular
          </Button>
        </>
      ) : (
        <>
          <Text style={styles.muted}>
            Ele ainda não está ligado à {familyName}. Depois de ligar, as crianças entram aqui com o desenho, sem e-mail nem senha.
          </Text>
          <Button onPress={() => run(linkDevice)} block disabled={busy}>
            Ligar este celular à família
          </Button>
        </>
      )}
      {problem ? <Notice tone="danger">{problem}</Notice> : null}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    panel: {
      gap: t.spacing['space-3'],
      padding: t.spacing['space-4'],
      borderRadius: t.radius['radius-lg'],
      backgroundColor: t.colors.surface,
      borderWidth: strokeWidth(t),
      borderColor: t.colors.line,
    },
    title: { ...t.text['title-3'], color: t.colors.ink },
    strong: { ...t.text.label, color: t.colors.ink },
    muted: { ...t.text.body, color: t.colors['ink-muted'] },
  });
}
