import type { AccessibilityPreferencesDto, UpdatePreferencesInput } from '@rotininha/contracts';
import { colorsByTheme, resolveThemeId, type NativeTheme } from '@rotininha/design-tokens';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { Notice, Segmented, SwitchRow, useThemedStyles, type SegmentedOption } from '@rotininha/ui-mobile';
import { errorMessage } from '../../../shared/api/index.ts';

type Palette = AccessibilityPreferencesDto['palette'];

const PALETTE_LABELS: Record<Palette, string> = { sol: 'Sol', mar: 'Mar', bosque: 'Bosque' };
const PALETTES = Object.keys(PALETTE_LABELS) as Palette[];

export interface PaletteSoundFormProps {
  preferences: AccessibilityPreferencesDto;
  /** Salva no servidor; recusa vira aviso na tela. */
  onChange: (changes: UpdatePreferencesInput) => Promise<void>;
}

/**
 * O que a Criança troca sozinha (ADR-0022, regra 4): a paleta e o som. Cada toque já salva, e o leitor de
 * tela anuncia o resultado. Com alto contraste ligado, a paleta fica guardada mas as cores não mudam.
 */
export function PaletteSoundForm({ preferences, onChange }: PaletteSoundFormProps) {
  const styles = useThemedStyles(createStyles);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(changes: UpdatePreferencesInput, done: string) {
    setBusy(true);
    setProblem(null);
    try {
      await onChange(changes);
      AccessibilityInfo.announceForAccessibility(done);
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const options: SegmentedOption<Palette>[] = PALETTES.map((palette) => {
    const colors = colorsByTheme[resolveThemeId({ palette, colorMode: preferences.colorMode, contrast: 'standard' })];
    return {
      value: palette,
      label: PALETTE_LABELS[palette],
      leading: (
        <View style={styles.swatches}>
          {[colors.primary, colors.accent, colors.manha].map((color, index) => (
            <View key={index} style={[styles.swatch, { backgroundColor: color }]} />
          ))}
        </View>
      ),
    };
  });

  return (
    <View style={styles.form}>
      <Segmented
        label="Cores"
        size="kid"
        options={options}
        value={preferences.palette}
        disabled={busy}
        onChange={(palette) => save({ palette }, `Cores trocadas para ${PALETTE_LABELS[palette]}.`)}
      />
      {preferences.contrast === 'high' ? (
        <Notice tone="info">O alto contraste está ligado, então as cores ficam como estão. Quem muda isso é um responsável.</Notice>
      ) : null}
      <SwitchRow
        label="Som"
        description="Sons quando você termina uma tarefa e quando o tempo acaba."
        value={preferences.sound}
        disabled={busy}
        onValueChange={(sound) => save({ sound }, sound ? 'Som ligado.' : 'Som desligado.')}
      />
      {problem ? <Notice tone="danger">{problem}</Notice> : null}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    form: { gap: t.spacing['space-5'] },
    swatches: { flexDirection: 'row' },
    swatch: {
      width: t.size['icon-md'],
      height: t.size['icon-md'],
      marginRight: -t.spacing['space-2'],
      borderRadius: t.radius['radius-pill'],
      borderWidth: t.spacing['space-1'] / 2,
      borderColor: t.colors.surface,
    },
  });
}
