import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClassName } from '@rotininha/ui-web';
import type { Child, Task } from '@rotininha/core';
import { toTaskView } from '@/entities/task';
import { DeleteTaskSection, deleteTaskAction } from '@/features/delete-task';
import { TaskForm, saveTaskAction } from '@/features/save-task';
import styles from './task-editor-page.module.css';

export const newTaskMetadata: Metadata = { title: 'Nova tarefa · Rotininha' };
export const editTaskMetadata: Metadata = {
  title: 'Editar tarefa · Rotininha',
};

export interface TaskEditorPageProps {
  familyChildren: readonly Child[];
  /** Tarefa em edição; ausente na criação. */
  task?: Task | null;
  /** Criança de onde a pessoa veio (lista de Tarefas). */
  defaultChildId?: string | null;
  /** Hoje em São Paulo (AAAA-MM-DD). */
  today: string;
}

/** Nova tarefa e Editar tarefa (protótipo Nova tarefa). A exclusão aparece só na edição. */
export function TaskEditorPage({
  familyChildren,
  task: entity = null,
  defaultChildId = null,
  today,
}: TaskEditorPageProps) {
  const task = entity ? toTaskView(entity) : null;
  const childId = task?.childId ?? defaultChildId;
  const backHref = childId
    ? `/tarefas?crianca=${encodeURIComponent(childId)}`
    : '/tarefas';
  const children = familyChildren.map((child) => ({
    id: child.id,
    nickname: child.nickname,
  }));
  return (
    <div className={styles.page}>
      <div>
        <Link
          href={backHref}
          className={buttonClassName({ variant: 'quiet', size: 'sm' })}
        >
          Voltar para as tarefas
        </Link>
      </div>
      <TaskForm
        action={saveTaskAction.bind(null, task?.id ?? null)}
        task={task}
        familyChildren={children}
        defaultChildId={defaultChildId}
        today={today}
        cancelHref={backHref}
      >
        {task && (
          <DeleteTaskSection
            title={task.title}
            action={deleteTaskAction.bind(null, task.id)}
          />
        )}
      </TaskForm>
    </div>
  );
}
