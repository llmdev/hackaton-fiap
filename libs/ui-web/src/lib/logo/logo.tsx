import { cx } from '../cx.ts';
import styles from './logo.module.css';

export interface LogoProps {
  /** `assinatura` = símbolo + nome (topo do web); `simbolo` = só o símbolo. */
  variant?: 'assinatura' | 'simbolo';
  className?: string;
}

/**
 * Marca "o caminho do dia": três sóis (manhã, tarde, noite) sobre a base da rotina.
 * As cores vêm do tema ativo, então a marca acompanha os 8 temas do design system.
 */
export function Logo({ variant = 'assinatura', className }: LogoProps) {
  return (
    <span className={cx(styles.logo, className)} role="img" aria-label="Rotininha">
      <svg viewBox="0 0 64 64" className={styles.mark} aria-hidden="true" focusable="false">
        <path className={styles.arc} d="M11 42 A21 21 0 0 1 53 42" />
        <circle className={styles.morning} cx="11.46" cy="37.63" r="5.5" />
        <circle className={styles.afternoon} cx="32" cy="21" r="8" />
        <circle className={styles.night} cx="52.54" cy="37.63" r="5.5" />
        <rect className={styles.ground} x="7" y="47" width="50" height="8" rx="4" />
      </svg>
      {variant === 'assinatura' && (
        <span className={styles.word} aria-hidden="true">
          rotininha
        </span>
      )}
    </span>
  );
}
