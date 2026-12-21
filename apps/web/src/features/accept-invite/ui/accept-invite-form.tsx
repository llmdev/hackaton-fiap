'use client';

import { useActionState } from 'react';
import { Button, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { acceptInviteAction, type AcceptInviteField } from '../api/accept-invite-action.ts';

export interface AcceptInviteFormProps {
  /** Código vindo do link do Convite. */
  defaultCode?: string;
  /** Troca a Server Action nos testes. */
  action?: typeof acceptInviteAction;
}

export function AcceptInviteForm({ defaultCode, action = acceptInviteAction }: AcceptInviteFormProps) {
  const [state, formAction, pending] = useActionState<FormState<AcceptInviteField>, FormData>(action, idleState);
  return (
    <form action={formAction} className={styles.form} noValidate>
      <TextField
        label="Código de convite"
        name="inviteCode"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        defaultValue={state.values?.inviteCode ?? defaultCode}
        hint="O código tem 6 caracteres e vale por 7 dias."
        error={state.fieldErrors?.inviteCode}
      />
      <Button type="submit" variant="secondary" block disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar na família'}
      </Button>
    </form>
  );
}
