import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { buttonClassName, Button } from '../button/button.tsx';
import { Icon } from '../icon/icon.tsx';
import styles from './photo-field.module.css';

/** O que a foto mostra agora: a escolhida, a atual ou nenhuma, e se a escolhida foi recusada antes de enviar. */
export interface PhotoFieldState {
  readonly url: string | null;
  readonly invalid: boolean;
}

export interface PhotoFieldProps {
  /** Rótulo sempre visível (guia do DS, seção 8). */
  label: string;
  /** Nome do arquivo no formulário. */
  name?: string;
  /** Nome do campo escondido que pede para apagar a foto atual (vai como "on"). */
  removeName?: string;
  /** Foto já guardada, servida pela API do app (ADR-0018). */
  currentUrl?: string | null;
  /** Tipos aceitos, como no atributo `accept`. */
  accept: string;
  /** Limite em bytes, conferido antes de enviar; o servidor confere de novo. */
  maxBytes: number;
  /** Erro quando a foto passa do limite. */
  tooLargeMessage: string;
  /** Texto do botão que volta para sem foto. */
  removeLabel: string;
  /** Dica abaixo dos botões. Some quando há erro. */
  hint?: string;
  /** Erro vindo do servidor. */
  error?: string;
  /** Avisa a pré-visualização e o formulário a cada troca. */
  onChange?: (state: PhotoFieldState) => void;
}

/**
 * Campo de foto do design system: escolher, trocar ou tirar, com o erro de tamanho antes de enviar.
 * O input de arquivo fica escondido e o rótulo com cara de botão abre a escolha.
 */
export function PhotoField({
  label,
  name = 'photo',
  removeName = 'removePhoto',
  currentUrl = null,
  accept,
  maxBytes,
  tooLargeMessage,
  removeLabel,
  hint,
  error,
  onChange,
}: PhotoFieldProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [keepCurrent, setKeepCurrent] = useState(currentUrl !== null);
  const [tooLarge, setTooLarge] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked);
  }, [picked]);

  const shown = picked ?? (keepCurrent ? currentUrl : null);
  const message = tooLarge ? tooLargeMessage : error;

  function update(next: { picked: string | null; keepCurrent: boolean; tooLarge: boolean }) {
    setPicked(next.picked);
    setKeepCurrent(next.keepCurrent);
    setTooLarge(next.tooLarge);
    onChange?.({ url: next.picked ?? (next.keepCurrent ? currentUrl : null), invalid: next.tooLarge });
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > maxBytes) {
      event.target.value = '';
      update({ picked: null, keepCurrent, tooLarge: true });
      return;
    }
    update({ picked: URL.createObjectURL(file), keepCurrent, tooLarge: false });
  }

  function clear() {
    if (input.current) input.current.value = '';
    update({ picked: null, keepCurrent: false, tooLarge: false });
  }

  return (
    <div className={styles.field}>
      <span className={styles.label} id={`${id}-label`}>
        {label}
      </span>
      <div className={styles.actions}>
        <input
          ref={input}
          id={id}
          className={styles.file}
          type="file"
          name={name}
          accept={accept}
          aria-labelledby={`${id}-label ${id}-button`}
          aria-describedby={message ? `${id}-error` : hint ? `${id}-hint` : undefined}
          aria-invalid={message ? true : undefined}
          onChange={pick}
        />
        <label id={`${id}-button`} htmlFor={id} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
          {shown ? 'Trocar foto' : 'Escolher foto'}
        </label>
        {shown && (
          <Button variant="quiet" size="sm" onClick={clear}>
            {removeLabel}
          </Button>
        )}
      </div>
      {currentUrl && !keepCurrent && <input type="hidden" name={removeName} value="on" />}
      {message ? (
        <span id={`${id}-error`} className={styles.error}>
          <Icon name="alerta" size="sm" />
          {message}
        </span>
      ) : (
        hint && (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
