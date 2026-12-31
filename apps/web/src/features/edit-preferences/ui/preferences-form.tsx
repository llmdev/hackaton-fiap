'use client';

import { startTransition, useActionState, useId, useState, type FormEvent } from 'react';
import { COLOR_MODES, FONT_SIZE_LEVELS, PALETTES, type AccessibilityPreferences, type ColorMode, type Palette } from '@rotininha/core';
import { Button, Notice, Segmented, Switch } from '@rotininha/ui-web';
import { COLOR_MODE_LABELS, FONT_SIZE_LABELS, PALETTE_LABELS, labelOptions } from '@/entities/preferences';
import { idleState, type FormState } from '@/shared';
import type { PreferencesField } from '../api/save-preferences-action.ts';
import { PreferencesPreview } from './preferences-preview.tsx';
import styles from './preferences-form.module.css';

type SavePreferences = (previous: FormState<PreferencesField>, formData: FormData) => Promise<FormState<PreferencesField>>;

export interface PreferencesFormProps {
  /** Server Action já ligada à Criança. */
  action: SavePreferences;
  nickname: string;
  preferences: AccessibilityPreferences;
  signInWithoutPattern: boolean;
}

const fontSizeOptions = labelOptions(FONT_SIZE_LEVELS, FONT_SIZE_LABELS);
const colorModeOptions = labelOptions(COLOR_MODES, COLOR_MODE_LABELS);
const paletteOptions = labelOptions(PALETTES, PALETTE_LABELS);

/**
 * Preferências de acessibilidade de uma Criança (ADR-0022): grupos em `fieldset`, cada opção com rótulo
 * visível, e a prévia do "Meu dia" ao lado mudando junto. Tudo funciona pelo teclado (setas nos grupos de
 * opção, espaço nos interruptores).
 */
export function PreferencesForm({ action, nickname, preferences: saved, signInWithoutPattern }: PreferencesFormProps) {
  const [state, formAction, pending] = useActionState<FormState<PreferencesField>, FormData>(action, idleState);
  const [preferences, setPreferences] = useState(saved);
  const id = useId();
  const set = <Name extends keyof AccessibilityPreferences>(name: Name, value: AccessibilityPreferences[Name]) =>
    setPreferences((current) => ({ ...current, [name]: value }));

  // Envia sem o reset automático que o React faz no formulário depois de uma action: os interruptores
  // ficariam desligados na tela enquanto a prévia e o que foi salvo continuam ligados.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className={styles.layout}>
      <form action={formAction} onSubmit={submit} className={styles.form} aria-labelledby={`${id}-title`} noValidate>
        <div>
          <h1 id={`${id}-title`} className={styles.title}>
            Acessibilidade de {nickname}
          </h1>
          <p className={styles.lead}>Vale em qualquer celular em que {nickname} entrar. Só os responsáveis mudam tudo isto.</p>
        </div>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Leitura</legend>
          <Segmented
            label="Tamanho da letra"
            name="fontSize"
            options={fontSizeOptions}
            defaultValue={String(saved.fontSize)}
            onChange={(value) => set('fontSize', Number(value) as AccessibilityPreferences['fontSize'])}
          />
          <p className={styles.hint}>Soma com o tamanho de letra que o celular já usa.</p>
          <Switch
            label="Fonte para dislexia"
            description="Letras mais abertas e mais espaço entre elas e entre as linhas."
            name="dyslexiaFont"
            checked={preferences.dyslexiaFont}
            onChange={(on) => set('dyslexiaFont', on)}
          />
        </fieldset>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Cores</legend>
          <div className={styles.row}>
            <Segmented
              label="Tema"
              name="colorMode"
              options={colorModeOptions}
              defaultValue={saved.colorMode}
              onChange={(value) => set('colorMode', value as ColorMode)}
            />
            <Segmented
              label="Paleta"
              name="palette"
              options={paletteOptions}
              defaultValue={saved.palette}
              onChange={(value) => set('palette', value as Palette)}
            />
          </div>
          <p className={styles.hint}>{nickname} também pode trocar a paleta no app.</p>
          <Switch
            label="Alto contraste"
            description="Cores mais fortes e bordas marcadas. Com ele ligado, a paleta não muda as cores."
            name="highContrast"
            checked={preferences.contrast === 'high'}
            onChange={(on) => set('contrast', on ? 'high' : 'standard')}
          />
        </fieldset>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Jeito de usar</legend>
          <Switch
            label="Modo simples"
            description="Uma ação por tela: o Meu dia mostra só a atividade da vez."
            name="simpleMode"
            checked={preferences.simpleMode}
            onChange={(on) => set('simpleMode', on)}
          />
          <Switch
            label="Movimento reduzido"
            description="Tira as animações. Se o celular já pede menos movimento, o app também segue o celular."
            name="reducedMotion"
            checked={preferences.reducedMotion}
            onChange={(on) => set('reducedMotion', on)}
          />
          <Switch
            label="Som"
            description={`Sons de concluir e de fim do tempo. ${nickname} também pode ligar e desligar no app.`}
            name="sound"
            checked={preferences.sound}
            onChange={(on) => set('sound', on)}
          />
        </fieldset>

        <fieldset className={styles.group}>
          <legend className={styles.groupTitle}>Entrada no celular</legend>
          <Switch
            label="Entrar sem desenho"
            description={`Um responsável entra no celular vinculado e escolhe ${nickname}. O app abre direto no dia de ${nickname} até um responsável sair ou desvincular o celular. Ajuda quem usa leitor de tela ou tem dificuldade para desenhar.`}
            name="signInWithoutPattern"
            defaultChecked={signInWithoutPattern}
          />
        </fieldset>

        {state.status === 'success' && <Notice tone="success">{state.message}</Notice>}
        {state.status === 'error' && <Notice tone="danger">{state.message}</Notice>}

        <div>
          {/* aria-disabled em vez de disabled: o botão não perde o foco enquanto salva (quem usa teclado ou
              leitor de tela continua no mesmo lugar), e o envio repetido é barrado em `submit`. */}
          <Button type="submit" icon="check" aria-disabled={pending}>
            {pending ? 'Salvando…' : 'Salvar preferências'}
          </Button>
        </div>
      </form>

      <aside className={styles.aside} aria-labelledby={`${id}-preview`}>
        <h2 id={`${id}-preview`} className={styles.asideTitle}>
          Como {nickname} vê
        </h2>
        <PreferencesPreview nickname={nickname} preferences={preferences} />
        <p className={styles.hint}>A prévia muda junto com as escolhas. No celular, vale depois de salvar.</p>
      </aside>
    </div>
  );
}
