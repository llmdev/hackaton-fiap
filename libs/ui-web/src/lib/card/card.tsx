import type { HTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import styles from './card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Elemento HTML do cartão. Use `section` com `aria-labelledby` quando ele tiver título. */
  as?: 'div' | 'section' | 'article';
  /** `none` para listas que encostam na borda (as linhas cuidam do próprio respiro). */
  padding?: 'none' | 'md' | 'lg';
}

/** Painel do responsável: superfície com borda leve e cantos `--radius-lg`, sem sombra. */
export function Card({ as: Element = 'div', padding = 'md', className, ...rest }: CardProps) {
  return <Element className={cx(styles.card, styles[`padding-${padding}`], className)} {...rest} />;
}
