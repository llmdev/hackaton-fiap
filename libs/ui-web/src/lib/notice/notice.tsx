import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import { Icon, type IconName } from '../icon/icon.tsx';
import styles from './notice.module.css';

/**
 * `danger` é só para erro de sistema ou de formulário, nunca para tarefa não feita.
 * `attention` é espera ("fica pra depois"), nunca punição (guia do DS, seção 4).
 */
export type NoticeTone = 'info' | 'success' | 'attention' | 'danger';

const TONE_ICON: Record<NoticeTone, IconName> = {
  info: 'chat',
  success: 'check',
  attention: 'timer',
  danger: 'alerta',
};

export interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: ReactNode;
  /** Ação opcional, como um `Button` pequeno. */
  action?: ReactNode;
  className?: string;
}

export function Notice({ tone = 'info', title, children, action, className }: NoticeProps) {
  return (
    <div className={cx(styles.notice, styles[tone], className)} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={TONE_ICON[tone]} className={styles.icon} />
      <div className={styles.body}>
        {title && <strong className={styles.title}>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
