import type { SVGProps } from 'react';
import { cx } from '../cx.ts';
import { iconNames as tokenIconNames, iconPaths, type IconName as TokenIconName } from '@rotininha/design-tokens';
import styles from './icon.module.css';

/** Ícones do design system Rotininha: grade de 24px, traço de 2px, cor vinda do texto (`currentColor`). */
export type IconName = TokenIconName;
export type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export const iconNames: IconName[] = tokenIconNames;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  name: IconName;
  /** Tokens `--icon-sm` (20) a `--icon-xl` (72). */
  size?: IconSize;
  /** Texto para leitores de tela. Sem ele o ícone é decorativo (`aria-hidden`). */
  label?: string;
}

export function Icon({ name, size = 'md', label, className, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx(styles.icon, styles[size], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      // Desenhos fixos do design system (iconPaths do design-tokens), nunca vindos do usuário.
      dangerouslySetInnerHTML={{ __html: iconPaths[name] }}
      {...rest}
    />
  );
}
