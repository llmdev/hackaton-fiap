import { cx } from '../cx.ts';
import styles from './avatar.module.css';

/** Tons do avatar do DS: os três períodos do dia. */
export type AvatarTone = 'manha' | 'tarde' | 'noite';
export type AvatarSize = 'md' | 'lg' | 'xl';

export interface AvatarProps {
  /** Nome ou apelido: vira as iniciais e o nome acessível. */
  name: string;
  tone?: AvatarTone;
  /** Foto, servida pela API do app (nunca uma URL pública, ADR-0018). Sem ela, aparecem as iniciais. */
  src?: string | null;
  /** `md` (40px) nas listas, `lg` (48px), `xl` (72px) na pré-visualização do cadastro. */
  size?: AvatarSize;
  className?: string;
}

/** Até duas iniciais, em maiúsculas: "Lia Bia" vira "LB". */
export function avatarInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR'))
    .join('');
}

/** Avatar do design system: foto ou iniciais sobre o tom do período (Rotininha.Avatar). */
export function Avatar({ name, tone = 'tarde', src, size = 'md', className }: AvatarProps) {
  return (
    <span className={cx(styles.avatar, styles[tone], styles[size], className)} role="img" aria-label={name}>
      {src ? <img className={styles.photo} src={src} alt="" /> : <span aria-hidden="true">{avatarInitials(name)}</span>}
    </span>
  );
}
