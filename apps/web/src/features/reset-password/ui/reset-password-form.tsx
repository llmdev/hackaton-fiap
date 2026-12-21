'use client';

import { useActionState } from 'react';
import { PASSWORD_MIN_LENGTH } from '@rotininha/contracts';
import { Button, Notice, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { resetPasswordAction, type ResetPasswordField } from '../api/reset-password-action.ts';

export interface ResetPasswordFormProps {
  /** Token que o link de troca de senha traz na URL. */
  token: string;
  /** Troca a Server Action nos testes. */
  action?: typeof resetPasswordAction;
}

export function ResetPasswordForm({ token, action = resetPasswordAction }: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState<FormState<ResetPasswordField>, FormData>(action, idleState);
  return (
    <form action={formAction} className={styles.form} noValidate>
      <input type="hidden" name="token" value={token} />
      <TextField
        label="Senha nova"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
        error={state.fieldErrors?.password}
      />
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <Button type="submit" block disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar senha nova'}
      </Button>
    </form>
  );
}
