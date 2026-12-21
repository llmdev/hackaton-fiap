import type { Metadata } from 'next';
import Link from 'next/link';
import { Notice } from '@rotininha/ui-web';
import { SignInForm } from '@/features/sign-in';
import styles from '@/shared/ui/account-form.module.css';
import { AccountShell } from '@/widgets/account-shell';

export const signInMetadata: Metadata = { title: 'Entrar · Rotininha' };

export interface SignInPageProps {
  /** Veio da troca de senha concluída. */
  passwordChanged?: boolean;
}

export function SignInPage({ passwordChanged = false }: SignInPageProps) {
  return (
    <AccountShell>
      <h1 className={styles.title}>Entrar</h1>
      {passwordChanged && (
        <Notice tone="success" title="Senha trocada">
          Entre com a senha nova.
        </Notice>
      )}
      <SignInForm />
      <p className={styles.footer}>
        Ainda não tem conta?{' '}
        <Link href="/criar-conta" className={styles.link}>
          Criar conta
        </Link>
      </p>
    </AccountShell>
  );
}
