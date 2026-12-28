import { useId, type SelectHTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import { Icon } from '../icon/icon.tsx';
import styles from './select.module.css';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'children'
> {
  /** Rótulo sempre visível (guia do DS, seção 8). */
  label: string;
  options: readonly SelectOption[];
  hint?: string;
  /** Erro do campo, ligado por `aria-describedby`, como no TextField. */
  error?: string;
}

/** Lista de escolha nativa com rótulo, dica e erro, no mesmo desenho do TextField. */
export function Select({
  label,
  options,
  hint,
  error,
  id,
  className,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  return (
    <div className={cx(styles.field, error && styles.hasError, className)}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <select
        id={fieldId}
        className={styles.select}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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
