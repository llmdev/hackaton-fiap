import type { CSSProperties } from 'react';
import { fontScales, resolveThemeId, themeCssVariables } from '@rotininha/design-tokens';
import type { AccessibilityPreferences } from '@rotininha/core';
import { Icon } from '@rotininha/ui-web';
import styles from './preferences-preview.module.css';

export interface PreferencesPreviewProps {
  nickname: string;
  preferences: AccessibilityPreferences;
}

/**
 * Um pedaço do "Meu dia" com as escolhas aplicadas: as cores do tema do DS, o tamanho da letra e a fonte
 * de leitura. Decorativo para o leitor de tela, que já ouve cada opção no formulário.
 */
export function PreferencesPreview({ nickname, preferences }: PreferencesPreviewProps) {
  const themeId = resolveThemeId(preferences);
  const style = { ...themeCssVariables(themeId), '--preview-scale': fontScales[preferences.fontSize] } as CSSProperties;
  const simple = preferences.simpleMode;

  return (
    <div className={preferences.dyslexiaFont ? `${styles.frame} ${styles.reading}` : styles.frame} style={style} data-theme-preview={themeId} aria-hidden="true">
      <div className={styles.band}>
        <span className={styles.title}>Meu dia</span>
        <span className={styles.greeting}>Oi, {nickname}! Um passo de cada vez.</span>
      </div>
      <div className={styles.body}>
        <div className={styles.task}>
          <span className={styles.icon}>
            <Icon name="manha" />
          </span>
          <span className={styles.taskText}>
            <strong>Escovar os dentes</strong>
            <span className={styles.meta}>Manhã, 2 sementes</span>
          </span>
        </div>
        <span className={styles.button}>Começar</span>
        {simple ? (
          <span className={styles.more}>Ver o dia todo</span>
        ) : (
          <div className={`${styles.task} ${styles.next}`}>
            <span className={styles.icon}>
              <Icon name="estrela" />
            </span>
            <span className={styles.taskText}>
              <strong>Arrumar a mochila</strong>
              <span className={styles.meta}>Tarde, 1 semente</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
