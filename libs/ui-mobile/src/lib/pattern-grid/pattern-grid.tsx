import { useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { DISABLED_OPACITY, strokeWidth } from '../theme/metrics.ts';
import { useThemedStyles } from '../theme/theme-provider.tsx';
import { addPoint, dotCenter, GRID_SIDE, hitTest, segmentBetween } from './pattern-geometry.ts';

/** `retry` pede outra tentativa sem tom de bronca; `locked` mostra a grade parada (login pausado). */
export type PatternGridStatus = 'idle' | 'retry' | 'success' | 'locked';

export interface PatternGridProps {
  /** Lado da grade, em pixels. */
  size: number;
  /** Recebe os pontos (0 a 8, linha por linha) na ordem desenhada, quando o dedo sai da tela. */
  onComplete: (points: number[]) => void;
  /** Chamado quando o desenho tem menos que `minPoints` pontos: não vale como tentativa. */
  onTooShort?: () => void;
  minPoints?: number;
  status?: PatternGridStatus;
  /** Mensagem abaixo da grade, lida pelo leitor de tela quando muda. */
  message?: string;
  /** Nome da grade para o leitor de tela. */
  accessibilityLabel?: string;
  /**
   * Dica para o leitor de tela. Desenhar com o leitor ligado é difícil, então a dica aponta o caminho
   * acessível: o Responsável liga "Entrar sem desenho" (ADR-0028).
   */
  accessibilityHint?: string;
}

export const PATTERN_GRID_HINT =
  'Arraste o dedo ligando pelo menos 4 pontos. Se usa leitor de tela, peça a um responsável para ligar Entrar sem desenho.';

const DOT_RATIO = 0.22;

/**
 * Grade 3×3 do Padrão de desenho (componente `PatternLock` do design system). O dedo liga os pontos;
 * ao soltar, o desenho vai para `onComplete`. Sem biblioteca de gestos: usa o sistema de toque do React
 * Native direto na grade (os pontos não recebem toque, então a posição é sempre relativa à grade).
 */
export function PatternGrid({
  size,
  onComplete,
  onTooShort,
  minPoints = 4,
  status = 'idle',
  message,
  accessibilityLabel = 'Grade para desenhar o caminho',
  accessibilityHint = PATTERN_GRID_HINT,
}: PatternGridProps) {
  const styles = useThemedStyles(createStyles);
  const [points, setPoints] = useState<number[]>([]);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const locked = status === 'locked';
  const dot = (size / GRID_SIDE) * DOT_RATIO;

  function track(event: GestureResponderEvent, current: number[]): number[] {
    const touch = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
    setFinger(touch);
    const hit = hitTest(touch, size);
    return hit === null ? current : addPoint(current, hit);
  }

  function release() {
    setFinger(null);
    if (points.length === 0) return;
    if (points.length < minPoints) {
      setPoints([]);
      onTooShort?.();
      return;
    }
    onComplete(points);
  }

  const tone = status === 'retry' ? styles.retry : status === 'success' ? styles.success : styles.active;
  const last = points.at(-1);
  const trail = finger && last !== undefined ? segmentBetween(dotCenter(last, size), finger) : null;

  return (
    <View style={styles.wrapper}>
      <View
        testID="pattern-grid"
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: locked }}
        style={[styles.grid, { width: size, height: size }, locked && styles.locked]}
        onStartShouldSetResponder={() => !locked}
        onMoveShouldSetResponder={() => !locked}
        onResponderGrant={(event) => setPoints(track(event, []))}
        onResponderMove={(event) => setPoints((current) => track(event, current))}
        onResponderRelease={release}
        onResponderTerminate={release}
      >
        {points.slice(1).map((point, i) => {
          const segment = segmentBetween(dotCenter(points[i] ?? point, size), dotCenter(point, size));
          return <Line key={`${points[i]}-${point}`} segment={segment} style={[styles.line, tone]} />;
        })}
        {trail ? <Line segment={trail} style={[styles.line, tone, styles.trail]} /> : null}
        {Array.from({ length: GRID_SIDE * GRID_SIDE }, (_, index) => {
          const center = dotCenter(index, size);
          const on = points.includes(index);
          return (
            <View
              key={index}
              pointerEvents="none"
              style={[
                styles.dot,
                { width: dot, height: dot, borderRadius: dot / 2, left: center.x - dot / 2, top: center.y - dot / 2 },
                on && styles.dotOn,
                on && tone,
              ]}
            />
          );
        })}
      </View>
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, status === 'retry' && styles.messageRetry]}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

function Line({ segment, style }: { segment: ReturnType<typeof segmentBetween>; style: object }) {
  return (
    <View
      pointerEvents="none"
      style={[
        style,
        {
          width: segment.length,
          left: segment.center.x - segment.length / 2,
          top: segment.center.y,
          transform: [{ rotate: `${segment.angle}deg` }],
        },
      ]}
    />
  );
}

function createStyles(t: NativeTheme) {
  const lineWidth = t.spacing['space-2'];
  return StyleSheet.create({
    wrapper: { alignItems: 'center', gap: t.spacing['space-3'] },
    grid: {
      position: 'relative',
      borderRadius: t.radius['radius-xl'],
      backgroundColor: t.colors.surface,
      borderWidth: strokeWidth(t),
      borderColor: t.colors.line,
    },
    locked: { opacity: DISABLED_OPACITY },
    dot: { position: 'absolute', backgroundColor: t.colors['surface-sunken'], borderWidth: strokeWidth(t), borderColor: t.colors['line-strong'] },
    dotOn: { borderColor: 'transparent' },
    line: { position: 'absolute', height: lineWidth, marginTop: -lineWidth / 2, borderRadius: lineWidth / 2 },
    trail: { opacity: DISABLED_OPACITY },
    active: { backgroundColor: t.colors.primary },
    retry: { backgroundColor: t.colors.attention },
    success: { backgroundColor: t.colors.success },
    message: { ...t.text['body-lg'], color: t.colors.ink, textAlign: 'center' },
    messageRetry: { color: t.colors.attention },
  });
}
