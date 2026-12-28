import type { Metadata } from 'next';
import Link from 'next/link';
import { PERIODS, type Child, type Task } from '@rotininha/core';
import {
  Icon,
  Notice,
  buttonClassName,
  iconNames,
  type IconName,
} from '@rotininha/ui-web';
import { ChildAvatar, toChildView } from '@/entities/child';
import {
  PERIOD_LABELS,
  PERIOD_TONES,
  describeRecurrence,
  describeSchedule,
  describeTiming,
  seedsLabel,
  toTaskView,
  type TaskView,
} from '@/entities/task';
import { OfferChoiceForm, offerChoiceAction } from '@/features/offer-choice';
import styles from './tasks-page.module.css';

export const tasksMetadata: Metadata = { title: 'Tarefas · Rotininha' };

/** Aviso depois de salvar, excluir ou oferecer uma escolha (vem na URL, sem nome de criança). */
export type TasksNotice =
  'criada' | 'criadas' | 'editada' | 'excluida' | 'escolha';

export interface TasksPageProps {
  familyChildren: readonly Child[];
  /** Criança cujas Tarefas aparecem; nula quando a Família ainda não tem crianças. */
  selectedChildId: string | null;
  /** Tarefas ativas da criança, na ordem do dia. */
  tasks: readonly Task[];
  /** Hoje em São Paulo (AAAA-MM-DD). */
  today: string;
  notice?: TasksNotice | null;
}

const NOTICES: Record<TasksNotice, { title: string; text: string }> = {
  criada: {
    title: 'Tarefa salva',
    text: 'Ela já aparece no Meu dia nos dias escolhidos.',
  },
  criadas: {
    title: 'Tarefas salvas',
    text: 'Criamos uma tarefa para cada criança. Cada uma se edita sozinha.',
  },
  editada: {
    title: 'Alterações salvas',
    text: 'Valem a partir de amanhã. A tarefa de hoje continua como estava.',
  },
  excluida: {
    title: 'Tarefa excluída',
    text: 'Ela sai do dia da criança a partir de amanhã. O histórico continua guardado.',
  },
  escolha: {
    title: 'Escolha oferecida',
    text: 'No dia, a criança escolhe uma das tarefas.',
  },
};

function taskIcon(icon: string): IconName {
  return iconNames.find((name) => name === icon) ?? 'estrela';
}

/** Tarefas por criança, agrupadas em manhã, tarde e noite como no dia dela (protótipo Painel e Nova tarefa). */
export function TasksPage({
  familyChildren,
  selectedChildId,
  tasks,
  today,
  notice = null,
}: TasksPageProps) {
  const children = familyChildren.map(toChildView);
  const selected =
    children.find((child) => child.id === selectedChildId) ?? null;
  const views = tasks.map(toTaskView);
  const newTaskHref = selected
    ? `/tarefas/nova?crianca=${encodeURIComponent(selected.id)}`
    : '/tarefas/nova';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Tarefas</h1>
          <p className={styles.lead}>
            O que cada criança faz em cada período do dia.
          </p>
        </div>
        {selected && (
          <Link href={newTaskHref} className={buttonClassName()}>
            <Icon name="mais" size="sm" />
            Nova tarefa
          </Link>
        )}
      </header>

      {notice && (
        <Notice
          tone="success"
          title={NOTICES[notice].title}
          className={styles.width}
        >
          {NOTICES[notice].text}
        </Notice>
      )}

      {children.length === 0 ? (
        <Notice title="Nenhuma criança cadastrada" className={styles.width}>
          <Link href="/familia/criancas/nova">Cadastre uma criança</Link> para
          montar a rotina dela.
        </Notice>
      ) : (
        <nav aria-label="Crianças" className={styles.children}>
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/tarefas?crianca=${encodeURIComponent(child.id)}`}
              className={styles.childLink}
              aria-current={child.id === selected?.id ? 'page' : undefined}
            >
              <ChildAvatar child={child} />
              {child.nickname}
            </Link>
          ))}
        </nav>
      )}

      {selected && views.length === 0 && (
        <Notice
          title={`${selected.nickname} ainda não tem tarefas`}
          className={styles.width}
        >
          Crie a primeira e ela aparece no Meu dia, no período certo.
        </Notice>
      )}

      {selected && views.length > 0 && (
        <div className={styles.day}>
          {PERIODS.map((period) => {
            const inPeriod = views.filter((task) => task.period === period);
            const tone = PERIOD_TONES[period];
            return (
              <section
                key={period}
                className={styles.period}
                data-tone={tone}
                aria-labelledby={`periodo-${period}`}
              >
                <h2 id={`periodo-${period}`} className={styles.periodTitle}>
                  <Icon name={tone} />
                  {PERIOD_LABELS[period]}
                </h2>
                {inPeriod.length > 0 ? (
                  <ul className={styles.list}>
                    {inPeriod.map((task) => (
                      <TaskRow key={task.id} task={task} />
                    ))}
                  </ul>
                ) : (
                  <p className={styles.empty}>Nada neste período.</p>
                )}
              </section>
            );
          })}
        </div>
      )}

      {selected && views.length >= 2 && (
        <div className={styles.width}>
          <OfferChoiceForm
            action={offerChoiceAction.bind(null, selected.id)}
            nickname={selected.nickname}
            tasks={views}
            today={today}
          />
        </div>
      )}
    </div>
  );
}

function TaskRow({ task }: { task: TaskView }) {
  const details = [
    describeRecurrence(task.recurrence),
    describeSchedule(task.schedule),
    describeTiming(task.timing),
  ].filter((detail): detail is string => detail !== null);
  return (
    <li className={styles.row}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name={taskIcon(task.icon)} />
      </span>
      <span className={styles.task}>
        <strong className={styles.taskTitle}>{task.title}</strong>
        <span className={styles.meta}>{details.join('. ')}</span>
      </span>
      <span className={styles.seeds}>
        <Icon name="semente" size="sm" />
        {seedsLabel(task.seeds)}
      </span>
      <Link
        href={`/tarefas/${encodeURIComponent(task.id)}`}
        className={buttonClassName({ variant: 'secondary', size: 'sm' })}
        aria-label={`Editar ${task.title}`}
      >
        Editar
      </Link>
    </li>
  );
}
