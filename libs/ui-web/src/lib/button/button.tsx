import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import { Icon, type IconName } from '../icon/icon.tsx';
import styles from './button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'help';
export type ButtonSize = 'sm' | 'md' | 'kid';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary` é a ação principal: uma por tela. `help` é o pedido de ajuda da criança. */
  variant?: ButtonVariant;
  /** `kid` usa `--target-kid` (64px). `sm` e `md` nunca ficam abaixo de `--target-min` (48px). */
  size?: ButtonSize;
  icon?: IconName;
  iconAfter?: IconName;
  /** Ocupa toda a largura disponível. */
  block?: boolean;
}

export interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}

/**
 * Classes do botão para outro elemento, como um link do framework (`next/link`), que a lib não importa (ADR-0014).
 * Ex.: `<Link href="/tarefas/nova" className={buttonClassName({ size: 'sm' })}>Nova tarefa</Link>`.
 */
export function buttonClassName({ variant = 'primary', size = 'md', block = false, className }: ButtonClassOptions = {}): string {
  return cx(styles.button, styles[variant], styles[size], block && styles.block, className);
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconAfter,
  block = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const iconSize = size === 'kid' ? 'md' : 'sm';
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, block, className })}
      {...rest}
    >
      {icon && <Icon name={icon} size={iconSize} />}
      {children !== undefined && children !== null && <span>{children}</span>}
      {iconAfter && <Icon name={iconAfter} size={iconSize} />}
    </button>
  );
}
