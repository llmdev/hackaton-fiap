import type { Metadata } from 'next';
import Link from 'next/link';
import { Notice } from '@rotininha/ui-web';
import { SignUpForm } from '@/features/sign-up';
import styles from '@/shared/ui/account-form.module.css';
import { AccountShell } from '@/widgets/account-shell';

export const signUpMetadata: Metadata = { title: 'Criar conta · Rotininha' };

export interface SignUpPageProps {
  /** Convite do link, já conferido. */
  invite?: { code: string; familyName: string } | null;
  /** Motivo de o Convite do link não valer (usado, expirado, inexistente). */
  inviteProblem?: string | null;
}

export function SignUpPage({ invite = null, inviteProblem = null }: SignUpPageProps) {
  return (
    <AccountShell>
      <h1 className={styles.title}>Criar conta</h1>
      {inviteProblem && (
        <Notice tone="attention" title="Convite sem validade">
          {inviteProblem} Você pode criar a conta e uma família nova, ou pedir outro código.
        </Notice>
      )}
      <SignUpForm invite={invite} />
      <p className={styles.footer}>
        Já tem conta?{' '}
        <Link href="/entrar" className={styles.link}>
          Entrar
        </Link>
      </p>
    </AccountShell>
  );
}
