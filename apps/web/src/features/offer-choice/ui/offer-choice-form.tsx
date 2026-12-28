'use client';

import { useActionState, useId, useState } from 'react';
import { calendarDate, occursOn, PERIODS, type Period } from '@rotininha/core';
import {
  Button,
  ChipGroup,
  Icon,
  Notice,
  Segmented,
  TextField,
} from '@rotininha/ui-web';
import { PERIOD_LABELS, type TaskView } from '@/entities/task';
import { idleState, type FormState } from '@/shared';
import type { ChoiceField } from '../api/offer-choice-action.ts';
import styles from './offer-choice-form.module.css';

type OfferChoice = (
  previous: FormState<ChoiceField>,
  formData: FormData,
) => Promise<FormState<ChoiceField>>;

export interface OfferChoiceFormProps {
  /** Server Action já ligada à criança. */
  action: OfferChoice;
  nickname: string;
  /** Tarefas ativas da criança. */
  tasks: readonly TaskView[];
  /** Hoje em São Paulo (AAAA-MM-DD). */
  today: string;
}

const periodOptions = PERIODS.map((period) => ({
  value: period,
  label: PERIOD_LABELS[period],
}));
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Tarefas que acontecem no dia e período: só elas podem entrar na Escolha (regra do core). */
function tasksOn(
  tasks: readonly TaskView[],
  date: string,
  period: Period,
): TaskView[] {
  if (!DATE_PATTERN.test(date)) return [];
  const day = calendarDate(date);
  return tasks.filter(
    (task) => task.period === period && occursOn(task.recurrence, day),
  );
}

/**
 * Oferecer uma Escolha (CA-001-19): num dia e período, 2 ou 3 Tarefas da criança; ela escolhe uma e as outras
 * somem daquele dia, sem contar como não feitas.
 */
export function OfferChoiceForm({
  action,
  nickname,
  tasks,
  today,
}: OfferChoiceFormProps) {
  const [state, formAction, pending] = useActionState<
    FormState<ChoiceField>,
    FormData
  >(action, idleState);
  const [date, setDate] = useState(today);
  const [period, setPeriod] = useState<Period>('afternoon');
  const [picked, setPicked] = useState<string[]>([]);
  const id = useId();
  const available = tasksOn(tasks, date, period);
  const selected = picked.filter((taskId) =>
    available.some((task) => task.id === taskId),
  );
  const errors = state.fieldErrors ?? {};

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className={styles.title}>
          <Icon name="escolha" />
          Oferecer uma escolha
        </h2>
        <p className={styles.lead}>
          {nickname} escolhe uma das tarefas. As outras somem daquele dia e não
          contam como não feitas.
        </p>
      </div>
      <form action={formAction} className={styles.form} noValidate>
        <div className={styles.row}>
          <TextField
            label="Dia"
            type="date"
            name="date"
            min={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            error={errors.date}
          />
          <Segmented
            label="Período"
            name="period"
            options={periodOptions}
            defaultValue={period}
            onChange={setPeriod}
          />
        </div>
        {available.length >= 2 ? (
          <ChipGroup
            label="Tarefas para escolher (2 ou 3)"
            name="taskIds"
            options={available.map((task) => ({
              value: task.id,
              label: task.title,
            }))}
            value={selected}
            onChange={setPicked}
            error={errors.taskIds}
          />
        ) : (
          <Notice tone="attention">
            {nickname} tem{' '}
            {available.length === 1 ? 'só uma tarefa' : 'nenhuma tarefa'} neste
            dia e período. Uma escolha precisa de pelo menos duas.
          </Notice>
        )}
        <div>
          <Button
            type="submit"
            variant="secondary"
            icon="escolha"
            disabled={pending || selected.length < 2 || selected.length > 3}
          >
            {pending ? 'Oferecendo…' : 'Oferecer a escolha'}
          </Button>
        </div>
      </form>
    </section>
  );
}
