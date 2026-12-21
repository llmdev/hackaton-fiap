'use client';

import { useActionState, useState } from 'react';
import { Button, Notice } from '@rotininha/ui-web';
import { createInviteAction, type CreateInviteState } from '../api/create-invite-action.ts';
import styles from './invite-generator.module.css';

export interface InviteGeneratorProps {
  /** Troca a Server Action nos testes. */
  action?: typeof createInviteAction;
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });

/**
 * Gera o Convite e mostra o código em blocos, um caractere por bloco, para ditar ou copiar.
 * O alfabeto do código não tem O, 0, I, 1 nem L, que se confundem.
 */
export function InviteGenerator({ action = createInviteAction }: InviteGeneratorProps) {
  const [state, formAction, pending] = useActionState<CreateInviteState>(action, { status: 'idle' });
  const [copied, setCopied] = useState<'code' | 'url' | null>(null);

  async function copy(what: 'code' | 'url', text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(what);
  }

  const invite = state.status === 'success' ? state.invite : null;

  return (
    <div className={styles.generator}>
      {invite && (
        <div className={styles.invite}>
          <p className={styles.code} aria-label={`Código ${invite.code.split('').join(' ')}`}>
            {invite.code.split('').map((char, index) => (
              <span key={index} className={styles.char} aria-hidden="true">
                {char}
              </span>
            ))}
          </p>
          <p className={styles.validity}>Vale até {dateFormat.format(new Date(invite.expiresAt))} e entra uma pessoa só.</p>
          <p className={styles.url}>{invite.url}</p>
          <div className={styles.actions}>
            <Button variant="secondary" size="sm" onClick={() => void copy('code', invite.code)}>
              Copiar código
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void copy('url', invite.url)}>
              Copiar link
            </Button>
          </div>
          <p className={styles.feedback} role="status">
            {copied === 'code' ? 'Código copiado.' : copied === 'url' ? 'Link copiado.' : ''}
          </p>
        </div>
      )}
      {state.status === 'error' && <Notice tone="danger">{state.message}</Notice>}
      <form action={formAction} onSubmit={() => setCopied(null)}>
        <Button type="submit" variant={invite ? 'quiet' : 'primary'} icon="mais" disabled={pending}>
          {pending ? 'Gerando convite…' : invite ? 'Gerar outro convite' : 'Gerar convite'}
        </Button>
      </form>
    </div>
  );
}
