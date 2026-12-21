'use client';

import { useActionState } from 'react';
import { PASSWORD_MIN_LENGTH } from '@rotininha/contracts';
import { Button, Notice, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { signUpAction, type SignUpField } from '../api/sign-up-action.ts';

export interface SignUpFormProps {
  /** Convite vindo do link (`/convite/CODIGO`), já conferido: o campo vem preenchido. */
  invite?: { code: string; familyName: string } | null;
  /** Troca a Server Action nos testes. */
  action?: typeof signUpAction;
}

/** Criar conta (protótipo WebLogin), com o código de Convite opcional. */
export function SignUpForm({ invite = null, action = signUpAction }: SignUpFormProps) {
  const [state, formAction, pending] = useActionState<FormState<SignUpField>, FormData>(action, idleState);
  return (
    <form action={formAction} className={styles.form} noValidate>
      {invite && (
        <Notice tone="info" title={`Convite da ${invite.familyName}`}>
          Ao criar a conta, você entra na família com as mesmas permissões de quem convidou.
        </Notice>
      )}
      <TextField label="Seu nome" name="name" autoComplete="name" required defaultValue={state.values?.name} error={state.fieldErrors?.name} />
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
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
        error={state.fieldErrors?.password}
      />
      <TextField
        label="Código de convite (opcional)"
        name="inviteCode"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        defaultValue={state.values?.inviteCode ?? invite?.code}
        hint="Se outro responsável te convidou, a conta já entra na família dele."
        error={state.fieldErrors?.inviteCode}
      />
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <Button type="submit" block disabled={pending}>
        {pending ? 'Criando conta…' : 'Criar conta'}
      </Button>
    </form>
  );
}
