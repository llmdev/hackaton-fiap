import type { Metadata } from 'next';
import Link from 'next/link';
import { RequestPasswordResetForm } from '@/features/request-password-reset';
import styles from '@/shared/ui/account-form.module.css';
import { AccountShell } from '@/widgets/account-shell';

export const forgotPasswordMetadata: Metadata = { title: 'Trocar a senha · Rotininha' };

export function ForgotPasswordPage() {
  return (
    <AccountShell>
      <h1 className={styles.title}>Trocar a senha</h1>
      <p className={styles.lead}>Mandamos um link para o seu e-mail. Ele vale por 1 hora.</p>
      <RequestPasswordResetForm />
      <Link href="/entrar" className={`${styles.link} ${styles.inlineLink}`}>
        Voltar para entrar
      </Link>
    </AccountShell>
  );
}
