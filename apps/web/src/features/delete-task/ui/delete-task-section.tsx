'use client';

import { useActionState, useState } from 'react';
import { Button, Notice } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from './delete-task-section.module.css';

type DeleteTask = (
  previous: FormState,
  formData: FormData,
) => Promise<FormState>;

export interface DeleteTaskSectionProps {
  title: string;
  /** Server Action já ligada à Tarefa. */
  action: DeleteTask;
}

/** Excluir a Tarefa, com um segundo clique para confirmar. O histórico continua no Painel. */
export function DeleteTaskSection({ title, action }: DeleteTaskSectionProps) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    idleState,
  );
  const [confirming, setConfirming] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="excluir-tarefa">
      <h2 id="excluir-tarefa" className={styles.title}>
        Excluir tarefa
      </h2>
      <p className={styles.text}>
        “{title}” sai do dia da criança a partir de amanhã. A de hoje e o que já
        foi feito continuam no histórico.
      </p>
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      {confirming ? (
        <form action={formAction} className={styles.actions}>
          <Button
            type="submit"
            variant="secondary"
            icon="check"
            disabled={pending}
          >
            {pending ? 'Excluindo…' : 'Sim, excluir a tarefa'}
          </Button>
          <Button variant="quiet" onClick={() => setConfirming(false)}>
            Manter a tarefa
          </Button>
        </form>
      ) : (
        <div>
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            Excluir tarefa
          </Button>
        </div>
      )}
    </section>
  );
}
