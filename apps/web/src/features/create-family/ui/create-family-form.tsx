'use client';

import { useActionState } from 'react';
import { Button, Notice, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from '@/shared/ui/account-form.module.css';
import { createFamilyAction, type CreateFamilyField } from '../api/create-family-action.ts';

export interface CreateFamilyFormProps {
  /** Troca a Server Action nos testes. */
  action?: typeof createFamilyAction;
}

export function CreateFamilyForm({ action = createFamilyAction }: CreateFamilyFormProps) {
  const [state, formAction, pending] = useActionState<FormState<CreateFamilyField>, FormData>(action, idleState);
  return (
    <form action={formAction} className={styles.form} noValidate>
      <TextField
        label="Nome da família"
        name="name"
        required
        defaultValue={state.values?.name}
        hint="É assim que a família aparece para os outros responsáveis."
        error={state.fieldErrors?.name}
      />
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <Button type="submit" block disabled={pending}>
        {pending ? 'Criando família…' : 'Criar família'}
      </Button>
    </form>
  );
}
