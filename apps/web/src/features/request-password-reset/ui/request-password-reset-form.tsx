'use client';

import { useActionState } from 'react';
import { Button, Notice, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { requestPasswordResetAction, type RequestPasswordResetField } from '../api/request-password-reset-action.ts';

export interface RequestPasswordResetFormProps {
  /** Troca a Server Action nos testes. */
  action?: typeof requestPasswordResetAction;
}

/** Recuperar a senha (protótipo WebLogin): pede o link, que vale por 1 hora. */
export function RequestPasswordResetForm({ action = requestPasswordResetAction }: RequestPasswordResetFormProps) {
  const [state, formAction, pending] = useActionState<FormState<RequestPasswordResetField>, FormData>(action, idleState);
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
      <Button type="submit" block disabled={pending}>
        {pending ? 'Enviando…' : 'Enviar link'}
      </Button>
      {state.status === 'success' && (
        <Notice tone="success" title="Link enviado">
          Se esse e-mail tiver conta, o link chega em alguns minutos. Olhe também a caixa de spam.
        </Notice>
      )}
      {state.message && <Notice tone="danger">{state.message}</Notice>}
    </form>
  );
}
