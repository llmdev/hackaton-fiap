import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import type { MyDayResponse, ReorderMyTaskInput } from '@rotininha/contracts';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY, Icon, strokeWidth, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { api, errorMessage } from '../../../shared/api/index.ts';
import type { ReorderVisibility } from '../model/reorder-visibility.ts';

export interface ReorderControlsProps {
  taskId: string;
  title: string;
  visibility: ReorderVisibility;
  /** O dia já na nova ordem, como o servidor devolveu. */
  onReordered: (day: MyDayResponse) => void;
  onError: (message: string) => void;
}

type Direction = ReorderMyTaskInput['direction'];

/**
 * "Eu escolho" a ordem: subir ou descer a Tarefa um lugar (ADR-0031). Dois botões de 48 px e as ações
 * acessíveis de ajuste (`increment`/`decrement`), para o leitor de tela mover sem arrastar.
 */
export function ReorderControls({ taskId, title, visibility, onReordered, onError }: ReorderControlsProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const [busy, setBusy] = useState(false);

  if (!visibility.up && !visibility.down) return null;

  async function move(direction: Direction) {
    if (busy || !visibility[direction]) return;
    setBusy(true);
    try {
      onReordered(await api.reorderMyTask({ taskId, direction }));
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const onAction = (event: AccessibilityActionEvent) => {
    void move(event.nativeEvent.actionName === 'increment' ? 'up' : 'down');
  };
  const button = (direction: Direction) => {
    const enabled = visibility[direction] && !busy;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={direction === 'up' ? `Subir ${title}` : `Descer ${title}`}
        accessibilityState={{ disabled: !enabled }}
        disabled={!enabled}
        onPress={() => void move(direction)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, !enabled && styles.disabled]}
      >
        <View style={direction === 'up' ? styles.up : styles.down}>
          <Icon name="seta" size="md" color={theme.colors.ink} />
        </View>
      </Pressable>
    );
  };

  // `accessible` faz do grupo um único foco ajustável no leitor de tela (deslizar para cima ou para baixo
  // move a Tarefa); os botões continuam no toque para quem não usa leitor de tela.
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Mudar a ordem de ${title}`}
      accessibilityActions={[
        ...(visibility.up ? [{ name: 'increment', label: 'Subir' }] : []),
        ...(visibility.down ? [{ name: 'decrement', label: 'Descer' }] : []),
      ]}
      onAccessibilityAction={onAction}
      style={styles.column}
    >
      {busy ? <ActivityIndicator accessibilityLabel="Mudando a ordem" color={theme.colors.primary} /> : null}
      {button('up')}
      {button('down')}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  const side = t.size['target-min'];
  return StyleSheet.create({
    column: { gap: t.spacing['space-1'], alignItems: 'center' },
    button: {
      width: side,
      height: side,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: t.radius['radius-md'],
      borderWidth: strokeWidth(t) * 0.75,
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
    },
    pressed: { backgroundColor: t.colors['surface-sunken'] },
    disabled: { opacity: DISABLED_OPACITY },
    // A seta do DS aponta para a direita: gira para cima ou para baixo.
    up: { transform: [{ rotate: '-90deg' }] },
    down: { transform: [{ rotate: '90deg' }] },
  });
}
