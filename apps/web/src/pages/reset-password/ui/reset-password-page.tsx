import type { Metadata } from 'next';
import Link from 'next/link';
import { Notice } from '@rotininha/ui-web';
import { ResetPasswordForm } from '@/features/reset-password';
import styles from '@/shared/ui/account-form.module.css';
import { AccountShell } from '@/widgets/account-shell';

export const resetPasswordMetadata: Metadata = { title: 'Senha nova · Rotininha' };

export interface ResetPasswordPageProps {
  /** Token do link; nulo quando o link expirou ou veio incompleto. */
  token: string | null;
}

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  return (
    <AccountShell>
      <h1 className={styles.title}>Senha nova</h1>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Notice tone="attention" title="Link sem validade">
          Este link de troca de senha expirou ou já foi usado. Peça um novo.
        </Notice>
      )}
      <Link href={token ? '/entrar' : '/recuperar-senha'} className={`${styles.link} ${styles.inlineLink}`}>
        {token ? 'Voltar para entrar' : 'Pedir um link novo'}
      </Link>
    </AccountShell>
  );
}
