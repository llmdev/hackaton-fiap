'use client';

import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { Button, Notice } from '@rotininha/ui-web';
import { idleState, type FormState } from '@/shared';
import styles from './remove-guardian-button.module.css';

type RemoveGuardian = (previous: FormState, formData: FormData) => Promise<FormState>;

export interface RemoveGuardianButtonProps {
  guardianId: string;
  guardianName: string;
  action: RemoveGuardian;
}

/**
 * "Remover" na linha do Responsável. Só tira depois de uma confirmação explícita, que diz o que muda:
 * a pessoa perde o acesso, e o que ela fez continua no histórico com o nome dela.
 */
export function RemoveGuardianButton({ guardianId, guardianName, action }: RemoveGuardianButtonProps) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, idleState);
  const [confirming, setConfirming] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (confirming) panel.current?.focus();
  }, [confirming]);

  if (!confirming) {
    return (
      <Button variant="quiet" size="sm" aria-label={`Remover ${guardianName}`} onClick={() => setConfirming(true)}>
        Remover
      </Button>
    );
  }

  return (
    <div ref={panel} tabIndex={-1} className={styles.confirm} role="group" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}>
      <strong id={`${id}-title`}>Remover {guardianName} da família?</strong>
      <p id={`${id}-text`} className={styles.text}>
        {guardianName} deixa de ver as crianças, as tarefas e o histórico. O que já foi feito por {guardianName} continua no histórico.
        Para voltar, só com um convite novo.
      </p>
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <form action={formAction} className={styles.actions}>
        <input type="hidden" name="guardianId" value={guardianId} />
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? 'Removendo…' : `Remover ${guardianName}`}
        </Button>
        <Button variant="quiet" size="sm" onClick={() => setConfirming(false)} disabled={pending}>
          Cancelar
        </Button>
      </form>
    </div>
  );
}
