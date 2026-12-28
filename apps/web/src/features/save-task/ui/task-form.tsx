'use client';

import { useActionState, useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { PERIODS, SKILLS, type Period, type Skill } from '@rotininha/core';
import {
  Button,
  ChipGroup,
  Icon,
  Notice,
  Segmented,
  Select,
  Switch,
  TextField,
  buttonClassName,
} from '@rotininha/ui-web';
import {
  LEVEL_LABELS,
  PERIOD_LABELS,
  SKILL_LABELS,
  TaskPreview,
  WEEKDAYS,
  describeTiming,
  isTaskIcon,
  taskIconOptions,
  type TaskView,
} from '@/entities/task';
import { idleState, type FormState } from '@/shared';
import { MAX_STEPS, type TaskField } from '../model/task-form-errors.ts';
import styles from './task-form.module.css';

type SaveTask = (
  previous: FormState<TaskField>,
  formData: FormData,
) => Promise<FormState<TaskField>>;

export interface TaskFormChild {
  id: string;
  nickname: string;
}

export interface TaskFormProps {
  /** Server Action já ligada à Tarefa (ou a nulo, na criação). */
  action: SaveTask;
  /** Tarefa em edição; ausente na criação. */
  task?: TaskView | null;
  /** Crianças da Família, para o "Para quem". */
  familyChildren: readonly TaskFormChild[];
  /** Criança já escolhida ao abrir (a da lista de onde a pessoa veio). */
  defaultChildId?: string | null;
  /** Hoje em São Paulo (AAAA-MM-DD): a data única começa nele. */
  today: string;
  cancelHref: string;
  /** Mais blocos abaixo dos botões (a exclusão, na edição). */
  children?: ReactNode;
}

const ALL_CHILDREN = 'all';
const periodOptions = PERIODS.map((period) => ({
  value: period,
  label: PERIOD_LABELS[period],
}));
const skillOptions = SKILLS.map((skill) => ({
  value: skill,
  label: SKILL_LABELS[skill],
}));
const repeatOptions = [
  { value: 'once', label: 'Uma vez' },
  { value: 'daily', label: 'Todo dia' },
  { value: 'weekly', label: 'Alguns dias' },
] as const;
const timingOptions = [
  { value: 'none', label: 'Sem tempo' },
  { value: 'guided', label: 'Guiada' },
  { value: 'max', label: 'Tempo máximo' },
] as const;
const confirmationOptions = [
  { value: 'guardian', label: 'Um responsável' },
  { value: 'autonomous', label: 'Ela mesma' },
  { value: 'by-level', label: 'Pelo nível' },
] as const;
const levelOptions = ([1, 2, 3, 4, 5] as const).map((level) => ({
  value: String(level),
  label: LEVEL_LABELS[level],
}));
const weekdayOptions = WEEKDAYS.map((day) => ({
  value: day.value,
  label: day.short,
  accessibleLabel: day.full,
}));

type Repeat = (typeof repeatOptions)[number]['value'];
type Timing = (typeof timingOptions)[number]['value'];
type Confirmation = (typeof confirmationOptions)[number]['value'];

const TIMING_HINTS: Record<Timing, string> = {
  none: 'No Meu dia aparece só o botão Terminei.',
  guided: 'Abre no Modo Foco: relógio que esvazia e uma etapa por vez.',
  max: 'Para coisas como videogame. Começa com uma contagem simples, sem Modo Foco.',
};

const CONFIRMATION_HINTS: Record<Confirmation, string> = {
  guardian: 'Toda vez que ela terminar, um responsável confirma.',
  autonomous: 'A criança dá a tarefa por terminada sozinha.',
  'by-level':
    'Quem já chegou ao nível escolhido nesta Habilidade termina sozinha; antes disso, um responsável confirma.',
};

/** Valores iniciais do formulário: os da Tarefa em edição ou os padrões do protótipo. */
function initialValues(task: TaskView | null, today: string) {
  const recurrence = task?.recurrence ?? { kind: 'daily' as const };
  const timing = task?.timing ?? { kind: 'none' as const };
  const confirmation = task?.confirmation ?? {
    kind: 'by-level' as const,
    level: 3 as const,
  };
  return {
    title: task?.title ?? '',
    icon: task && isTaskIcon(task.icon) ? task.icon : 'estrela',
    skill: task?.skill ?? ('organization' as Skill),
    steps: task ? [...task.steps] : [],
    period: task?.period ?? ('morning' as Period),
    repeat: recurrence.kind as Repeat,
    date: recurrence.kind === 'once' ? recurrence.date : today,
    weekdays:
      recurrence.kind === 'weekly'
        ? recurrence.weekdays.map(String)
        : ['1', '2', '3', '4', '5'],
    hasSchedule: task?.schedule != null,
    start: task?.schedule?.start ?? '07:30',
    end: task?.schedule?.end ?? '07:45',
    childCanReorder: task?.childCanReorder ?? false,
    timing: timing.kind as Timing,
    durationMinutes: String(
      timing.kind === 'guided' ? timing.durationMinutes : 20,
    ),
    minimumTime: timing.kind === 'guided' && timing.minimumTime,
    limitMinutes: String(timing.kind === 'max' ? timing.limitMinutes : 60),
    seeds: String(task?.seeds ?? 3),
    confirmation: confirmation.kind as Confirmation,
    level: String(confirmation.kind === 'by-level' ? confirmation.level : 3),
  };
}

/** Nova tarefa e Editar tarefa (protótipo Nova tarefa), com o "Como a criança vê" ao lado. */
export function TaskForm({
  action,
  task = null,
  familyChildren,
  defaultChildId = null,
  today,
  cancelHref,
  children,
}: TaskFormProps) {
  const [state, formAction, pending] = useActionState<
    FormState<TaskField>,
    FormData
  >(action, idleState);
  const [values, setValues] = useState(() => initialValues(task, today));
  const [target, setTarget] = useState(
    task?.childId ?? defaultChildId ?? familyChildren[0]?.id ?? '',
  );
  const id = useId();
  const isEdit = task !== null;
  const errors = state.fieldErrors ?? {};
  const set = <Key extends keyof typeof values>(
    key: Key,
    value: (typeof values)[Key],
  ) => setValues((current) => ({ ...current, [key]: value }));

  const targetOptions = [
    ...familyChildren.map((child) => ({
      value: child.id,
      label: child.nickname,
    })),
    ...(familyChildren.length > 1
      ? [{ value: ALL_CHILDREN, label: 'Todas as crianças' }]
      : []),
  ];
  const editedChild = familyChildren.find(
    (child) => child.id === task?.childId,
  );
  const steps = values.steps;
  const seeds = Number(values.seeds);
  const previewTiming =
    values.timing === 'guided'
      ? describeTiming({
          kind: 'guided',
          durationMinutes: Number(values.durationMinutes) || 0,
          minimumTime: values.minimumTime,
        })
      : values.timing === 'max'
        ? describeTiming({
            kind: 'max',
            limitMinutes: Number(values.limitMinutes) || 0,
          })
        : null;

  return (
    <div className={styles.layout}>
      <div className={styles.column}>
        <form action={formAction} className={styles.form} noValidate>
          <h1 className={styles.title}>
            {isEdit ? 'Editar tarefa' : 'Nova tarefa'}
          </h1>
          {isEdit && (
            <Notice title="As mudanças valem a partir de amanhã">
              A tarefa de hoje continua como estava, mesmo que já tenha
              começado. O histórico não muda.
            </Notice>
          )}

          <section className={styles.group} aria-labelledby={`${id}-what`}>
            <h2 id={`${id}-what`} className={styles.groupTitle}>
              O que fazer
            </h2>
            <TextField
              label="Nome da tarefa"
              name="title"
              autoComplete="off"
              maxLength={80}
              hint="Comece com um verbo: a criança lê isso."
              value={values.title}
              onChange={(event) => set('title', event.target.value)}
              error={errors.title}
            />
            <Select
              label="Habilidade"
              name="skill"
              options={skillOptions}
              value={values.skill}
              onChange={(event) =>
                set(
                  'skill',
                  SKILLS.find((skill) => skill === event.target.value) ??
                    values.skill,
                )
              }
              error={errors.skill}
            />
            <fieldset className={styles.iconPicker}>
              <legend className={styles.label}>Ícone</legend>
              <div className={styles.icons}>
                {taskIconOptions.map((option) => (
                  <label
                    key={option.value}
                    className={styles.iconOption}
                    title={option.label}
                  >
                    <input
                      type="radio"
                      name="icon"
                      value={option.value}
                      className={styles.radio}
                      checked={values.icon === option.value}
                      onChange={() => set('icon', option.value)}
                      aria-label={option.label}
                    />
                    <span className={styles.iconFace}>
                      <Icon name={option.value} />
                    </span>
                  </label>
                ))}
              </div>
              {errors.icon && <FieldError message={errors.icon} />}
            </fieldset>
            <div className={styles.steps}>
              <span className={styles.label} id={`${id}-steps`}>
                Etapas (opcional)
              </span>
              {steps.length > 0 && (
                <ol className={styles.stepList} aria-labelledby={`${id}-steps`}>
                  {steps.map((step, index) => (
                    <li key={index} className={styles.step}>
                      <TextField
                        label={`Etapa ${index + 1}`}
                        name="steps"
                        autoComplete="off"
                        maxLength={80}
                        value={step}
                        onChange={(event) =>
                          set(
                            'steps',
                            steps.map((current, position) =>
                              position === index ? event.target.value : current,
                            ),
                          )
                        }
                      />
                      <Button
                        variant="quiet"
                        size="sm"
                        aria-label={`Tirar a etapa ${index + 1}`}
                        onClick={() =>
                          set(
                            'steps',
                            steps.filter((_, position) => position !== index),
                          )
                        }
                      >
                        Tirar
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
              {errors.steps && <FieldError message={errors.steps} />}
              {steps.length < MAX_STEPS && (
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="mais"
                    onClick={() => set('steps', [...steps, ''])}
                  >
                    Adicionar etapa
                  </Button>
                </div>
              )}
              <p className={styles.hint}>
                Na tarefa guiada, a criança vê uma etapa por vez.
              </p>
            </div>
          </section>

          <section className={styles.group} aria-labelledby={`${id}-who`}>
            <h2 id={`${id}-who`} className={styles.groupTitle}>
              Para quem
            </h2>
            {isEdit ? (
              <>
                <input type="hidden" name="target" value={task.childId} />
                <p className={styles.text}>
                  {editedChild?.nickname ?? 'Criança'}. Cada tarefa é de uma
                  criança só; para outra, crie uma tarefa nova.
                </p>
              </>
            ) : familyChildren.length === 0 ? (
              <Notice tone="attention" title="Nenhuma criança cadastrada">
                <Link href="/familia/criancas/nova">Cadastre uma criança</Link>{' '}
                antes de criar tarefas.
              </Notice>
            ) : (
              <>
                <Segmented
                  label="Criança"
                  name="target"
                  options={targetOptions}
                  defaultValue={target}
                  onChange={setTarget}
                />
                <p className={styles.hint}>
                  {target === ALL_CHILDREN
                    ? `Vai criar ${familyChildren.length} tarefas separadas, uma para cada criança. Depois, cada uma se edita sozinha.`
                    : 'A tarefa aparece só no dia desta criança.'}
                </p>
              </>
            )}
            {errors.target && <FieldError message={errors.target} />}
          </section>

          <section className={styles.group} aria-labelledby={`${id}-when`}>
            <h2 id={`${id}-when`} className={styles.groupTitle}>
              Quando
            </h2>
            <Segmented
              label="Período"
              name="period"
              options={periodOptions}
              defaultValue={values.period}
              onChange={(value) => set('period', value)}
            />
            <Segmented
              label="Repete"
              name="repeat"
              options={repeatOptions}
              defaultValue={values.repeat}
              onChange={(value) => set('repeat', value)}
            />
            {values.repeat === 'once' && (
              <TextField
                label="Dia"
                type="date"
                name="date"
                min={today}
                value={values.date}
                onChange={(event) => set('date', event.target.value)}
                error={errors.date}
              />
            )}
            {values.repeat === 'weekly' && (
              <ChipGroup
                label="Dias da semana"
                name="weekdays"
                options={weekdayOptions}
                value={values.weekdays}
                onChange={(weekdays) => set('weekdays', weekdays)}
                error={errors.weekdays}
              />
            )}
            <Switch
              label="Tem horário marcado"
              description="Com horário, a tarefa fica fixa na linha do tempo."
              name="hasSchedule"
              checked={values.hasSchedule}
              onChange={(on) =>
                setValues((current) => ({
                  ...current,
                  hasSchedule: on,
                  childCanReorder: on ? false : current.childCanReorder,
                }))
              }
            />
            {values.hasSchedule ? (
              <div className={styles.row}>
                <TextField
                  label="Começa"
                  type="time"
                  name="start"
                  value={values.start}
                  onChange={(event) => set('start', event.target.value)}
                  error={errors.start}
                />
                <TextField
                  label="Termina"
                  type="time"
                  name="end"
                  value={values.end}
                  onChange={(event) => set('end', event.target.value)}
                  error={errors.end}
                />
              </div>
            ) : (
              <Switch
                label="A criança pode mudar a ordem"
                description="Ela arrasta esta tarefa dentro do período."
                name="childCanReorder"
                checked={values.childCanReorder}
                onChange={(on) => set('childCanReorder', on)}
              />
            )}
            {errors.childCanReorder && (
              <FieldError message={errors.childCanReorder} />
            )}
          </section>

          <section className={styles.group} aria-labelledby={`${id}-time`}>
            <h2 id={`${id}-time`} className={styles.groupTitle}>
              Tempo da tarefa
            </h2>
            <Segmented
              label="Como a criança faz"
              name="timing"
              options={timingOptions}
              defaultValue={values.timing}
              onChange={(value) => set('timing', value)}
            />
            <p className={styles.hint}>{TIMING_HINTS[values.timing]}</p>
            {values.timing === 'guided' && (
              <>
                <TextField
                  label="Duração em minutos"
                  type="number"
                  inputMode="numeric"
                  name="durationMinutes"
                  min={1}
                  max={120}
                  value={values.durationMinutes}
                  onChange={(event) =>
                    set('durationMinutes', event.target.value)
                  }
                  error={errors.durationMinutes}
                />
                <Switch
                  label="Exigir o tempo todo para concluir"
                  description="Ela só consegue terminar depois que o relógio rodar inteiro. Pausas não contam."
                  name="minimumTime"
                  checked={values.minimumTime}
                  onChange={(on) => set('minimumTime', on)}
                />
              </>
            )}
            {values.timing === 'max' && (
              <TextField
                label="Tempo máximo em minutos"
                type="number"
                inputMode="numeric"
                name="limitMinutes"
                min={1}
                max={1440}
                hint="Quando acabar, ela recebe um aviso e vocês recebem um alerta. Nada é bloqueado."
                value={values.limitMinutes}
                onChange={(event) => set('limitMinutes', event.target.value)}
                error={errors.limitMinutes}
              />
            )}
          </section>

          <section className={styles.group} aria-labelledby={`${id}-seeds`}>
            <h2 id={`${id}-seeds`} className={styles.groupTitle}>
              Sementes e confirmação
            </h2>
            <TextField
              label="Sementes ao terminar"
              type="number"
              inputMode="numeric"
              name="seeds"
              min={1}
              max={10}
              hint="De 1 a 10."
              value={values.seeds}
              onChange={(event) => set('seeds', event.target.value)}
              error={errors.seeds}
            />
            <Segmented
              label="Quem confirma que terminou"
              name="confirmation"
              options={confirmationOptions}
              defaultValue={values.confirmation}
              onChange={(value) => set('confirmation', value)}
            />
            {values.confirmation === 'by-level' && (
              <Segmented
                label="A partir de qual nível ela faz sozinha"
                name="level"
                options={levelOptions}
                defaultValue={values.level}
                onChange={(value) => set('level', value)}
              />
            )}
            {errors.level && <FieldError message={errors.level} />}
            <Notice>{CONFIRMATION_HINTS[values.confirmation]}</Notice>
          </section>

          {state.message && <Notice tone="danger">{state.message}</Notice>}

          <div className={styles.actions}>
            <Button
              type="submit"
              icon="check"
              disabled={pending || (!isEdit && familyChildren.length === 0)}
            >
              {pending
                ? 'Salvando…'
                : isEdit
                  ? 'Salvar alterações'
                  : 'Salvar tarefa'}
            </Button>
            <Link
              href={cancelHref}
              className={buttonClassName({ variant: 'quiet' })}
            >
              Cancelar
            </Link>
          </div>
        </form>
        {children}
      </div>

      <aside className={styles.preview} aria-labelledby={`${id}-preview`}>
        <h2 id={`${id}-preview`} className={styles.groupTitle}>
          Como a criança vê
        </h2>
        <TaskPreview
          title={values.title.trim() || 'Nova tarefa'}
          icon={values.icon}
          skill={values.skill}
          period={values.period}
          time={values.hasSchedule ? values.start : null}
          seeds={Number.isInteger(seeds) && seeds >= 1 ? seeds : 1}
          stepCount={steps.filter((step) => step.trim() !== '').length}
          timing={previewTiming}
        />
      </aside>
    </div>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <span className={styles.error} role="alert">
      <Icon name="alerta" size="sm" />
      {message}
    </span>
  );
}
