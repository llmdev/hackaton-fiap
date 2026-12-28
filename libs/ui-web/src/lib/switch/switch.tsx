import { useId, useState, type InputHTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import styles from './switch.module.css';

export interface SwitchProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'role' | 'onChange' | 'children'
> {
  /** Rótulo sempre visível, que nomeia o interruptor. */
  label: string;
  /** Explica o que muda quando liga. */
  description?: string;
  /** Avisa o novo estado (o interruptor pode ser controlado por `checked` ou livre com `defaultChecked`). */
  onChange?: (checked: boolean) => void;
}

/**
 * Interruptor liga/desliga (Rotininha.Switch). É um checkbox de verdade com `role="switch"`: vai no envio do
 * formulário com o valor `on` quando ligado, e o espaço alterna como em qualquer checkbox.
 */
export function Switch({
  label,
  description,
  onChange,
  checked,
  defaultChecked,
  id,
  className,
  disabled,
  ...rest
}: SwitchProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = `${fieldId}-description`;
  const [free, setFree] = useState(defaultChecked ?? false);
  const on = checked ?? free;

  return (
    <div className={cx(styles.switch, disabled && styles.disabled, className)}>
      <input
        id={fieldId}
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={on}
        disabled={disabled}
        aria-describedby={description ? descriptionId : undefined}
        onChange={(event) => {
          if (checked === undefined) setFree(event.target.checked);
          onChange?.(event.target.checked);
        }}
        {...rest}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      <span className={styles.text}>
        <label htmlFor={fieldId} className={styles.label}>
          {label}
        </label>
        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
    </div>
  );
}
