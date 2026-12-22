'use client';

import { useActionState, useState } from 'react';
import { Button, Notice, TextField } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import type { DeleteChildField } from '../api/delete-child-action.ts';
import { matchesNickname } from '../model/confirmation.ts';
import styles from './delete-child-section.module.css';

type DeleteChild = (previous: FormState<DeleteChildField>, formData: FormData) => Promise<FormState<DeleteChildField>>;

export interface DeleteChildSectionProps {
  nickname: string;
  /** Server Action já ligada à Criança. */
  action: DeleteChild;
}

/** Excluir para sempre, só depois de digitar o apelido (CA-002-09). Não dá para desfazer. */
export function DeleteChildSection({ nickname, action }: DeleteChildSectionProps) {
  const [state, formAction, pending] = useActionState<FormState<DeleteChildField>, FormData>(action, idleState);
  const [typed, setTyped] = useState(state.values?.confirmation ?? '');
  const confirmed = matchesNickname(typed, nickname);

  return (
    <section className={styles.section} aria-labelledby="excluir-crianca">
      <h2 id="excluir-crianca" className={styles.title}>
        Excluir {nickname}
      </h2>
      <p className={styles.text}>
        Apaga para sempre o cadastro, as tarefas, as sementes, o histórico e as fotos de {nickname}. Não dá para desfazer.
      </p>
      <form action={formAction} className={styles.form} noValidate>
        <TextField
          label={`Para confirmar, digite ${nickname}`}
          name="confirmation"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          error={state.fieldErrors?.confirmation}
        />
        {state.message && <Notice tone="danger">{state.message}</Notice>}
        <div>
          <Button type="submit" variant="secondary" disabled={!confirmed || pending}>
            {pending ? 'Excluindo…' : `Excluir ${nickname} para sempre`}
          </Button>
        </div>
      </form>
    </section>
  );
}
