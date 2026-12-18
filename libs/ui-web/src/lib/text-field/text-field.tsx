import { useId, type InputHTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import { Icon } from '../icon/icon.tsx';
import styles from './text-field.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'children'> {
  /** Rótulo sempre visível (guia do DS, seção 8). */
  label: string;
  /** Dica curta abaixo do campo. Some quando há erro. */
  hint?: string;
  /** Erro de formulário: diz o que fazer, sem culpa. Liga-se ao campo por `aria-describedby`. */
  error?: string;
}

export function TextField({ label, hint, error, id, type = 'text', className, ...rest }: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cx(styles.field, error && styles.hasError, className)}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <input
        id={fieldId}
        type={type}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      {error ? (
        <span id={errorId} className={styles.error}>
          <Icon name="alerta" size="sm" />
          {error}
        </span>
      ) : (
        hint && (
          <span id={hintId} className={styles.hint}>
            {hint}
          </span>
        )
      )}
    </div>
  );
}
