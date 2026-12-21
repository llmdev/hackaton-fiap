'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { signInAction, type SignInField } from '../api/sign-in-action.ts';

export interface SignInFormProps {
  /** Troca a Server Action nos testes. */
  action?: typeof signInAction;
}

/** Entrar (protótipo WebLogin). O erro de credencial fica no campo da senha, sem dizer qual dos dois errou. */
export function SignInForm({ action = signInAction }: SignInFormProps) {
  const [state, formAction, pending] = useActionState<FormState<SignInField>, FormData>(action, idleState);
  return (
    <form action={formAction} className={styles.form} noValidate>
      <TextField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <Link href="/recuperar-senha" className={`${styles.link} ${styles.inlineLink}`}>
        Esqueci minha senha
      </Link>
      <Button type="submit" block disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
