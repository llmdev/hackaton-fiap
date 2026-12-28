import { useState } from 'react';
import { cx } from '../cx.ts';
import { Icon } from '../icon/icon.tsx';
import styles from './chip-group.module.css';

export interface ChipOption<Value extends string = string> {
  value: Value;
  /** Texto na pílula (pode ser curto, como "S" para segunda). */
  label: string;
  /** Nome completo para leitores de tela quando o texto da pílula é abreviado. */
  accessibleLabel?: string;
}

export interface ChipGroupProps<Value extends string = string> {
  /** Legenda do grupo, sempre visível. */
  label: string;
  options: readonly ChipOption<Value>[];
  /** Com `name`, cada pílula marcada vai no formulário (um valor por pílula, lido com `getAll`). */
  name?: string;
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onChange?: (value: Value[]) => void;
  error?: string;
  className?: string;
}

/**
 * Várias escolhas em pílulas (os dias da semana na Nova tarefa). Cada pílula é um checkbox de verdade,
 * com o rótulo desenhado como pílula: teclado, leitor de tela e envio do formulário funcionam sem script.
 */
export function ChipGroup<Value extends string = string>({
  label,
  options,
  name,
  value,
  defaultValue = [],
  onChange,
  error,
  className,
}: ChipGroupProps<Value>) {
  const [free, setFree] = useState<readonly Value[]>(defaultValue);
  const selected = value ?? free;

  function toggle(option: Value, on: boolean) {
    const next = options
      .map((item) => item.value)
      .filter((item) => (item === option ? on : selected.includes(item)));
    if (value === undefined) setFree(next);
    onChange?.(next);
  }

  return (
    <fieldset className={cx(styles.group, className)}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.chips}>
        {options.map((option) => (
          <label
            key={option.value}
            className={styles.chip}
            title={option.accessibleLabel}
          >
            <input
              type="checkbox"
              className={styles.input}
              name={name}
              value={option.value}
              checked={selected.includes(option.value)}
              aria-label={option.accessibleLabel}
              onChange={(event) => toggle(option.value, event.target.checked)}
            />
            <span className={styles.face}>{option.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <span className={styles.error} role="alert">
          <Icon name="alerta" size="sm" />
          {error}
        </span>
      )}
    </fieldset>
  );
}
