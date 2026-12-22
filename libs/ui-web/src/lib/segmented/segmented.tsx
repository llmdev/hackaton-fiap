import { useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../cx.ts';
import styles from './segmented.module.css';

export interface SegmentedOption<Value extends string = string> {
  value: Value;
  label: string;
}

export interface SegmentedProps<Value extends string = string> {
  /** Rótulo sempre visível, que também nomeia o grupo. */
  label: string;
  options: readonly SegmentedOption<Value>[];
  defaultValue?: Value;
  onChange?: (value: Value) => void;
  /** Com `name`, o valor escolhido vai junto no envio do formulário. */
  name?: string;
  className?: string;
}

/** Escolha única em trilho (Rotininha.Segmented). As setas trocam a opção, como num grupo de rádios. */
export function Segmented<Value extends string = string>({ label, options, defaultValue, onChange, name, className }: SegmentedProps<Value>) {
  const [value, setValue] = useState<Value | undefined>(defaultValue ?? options[0]?.value);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function choose(next: Value) {
    setValue(next);
    onChange?.(next);
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step || options.length === 0) return;
    event.preventDefault();
    const nextIndex = (index + step + options.length) % options.length;
    const next = options[nextIndex];
    if (!next) return;
    choose(next.value);
    buttons.current[nextIndex]?.focus();
  }

  return (
    <div className={cx(styles.segmented, className)} role="radiogroup" aria-label={label}>
      <span className={styles.label} aria-hidden="true">
        {label}
      </span>
      <div className={styles.track}>
        {options.map((option, index) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              ref={(element) => {
                buttons.current[index] = element;
              }}
              className={cx(styles.option, on && styles.on)}
              onClick={() => choose(option.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {name && <input type="hidden" name={name} value={value ?? ''} />}
    </div>
  );
}
