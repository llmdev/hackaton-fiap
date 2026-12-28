import {
  currentDefinition,
  type ConfirmationMode,
  type Period,
  type Recurrence,
  type Schedule,
  type Skill,
  type SkillLevel,
  type Task,
  type TaskRevision,
  type TaskTiming,
} from '@rotininha/core';
import type { IconName } from '@rotininha/ui-web';

// Rótulos de Tarefa nas palavras do produto (GLOSSARY.md e protótipo Nova tarefa).

export const SKILL_LABELS: Record<Skill, string> = {
  'self-care': 'Autocuidado',
  organization: 'Organização',
  studies: 'Estudos',
  home: 'Casa',
  social: 'Convivência',
  movement: 'Corpo em movimento',
};

export const PERIOD_LABELS: Record<Period, string> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
};

/** Ícone e tom do design system de cada período (os mesmos do avatar: manhã, tarde e noite). */
export const PERIOD_TONES: Record<Period, 'manha' | 'tarde' | 'noite'> = {
  morning: 'manha',
  afternoon: 'tarde',
  evening: 'noite',
};

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Broto',
  2: 'Muda',
  3: 'Arbusto',
  4: 'Árvore',
  5: 'Floresta',
};

/** Dias na ordem da semana brasileira (segunda primeiro); o valor é o do core (0 = domingo). */
export const WEEKDAYS = [
  { value: '1', short: 'S', full: 'Segunda' },
  { value: '2', short: 'T', full: 'Terça' },
  { value: '3', short: 'Q', full: 'Quarta' },
  { value: '4', short: 'Q', full: 'Quinta' },
  { value: '5', short: 'S', full: 'Sexta' },
  { value: '6', short: 'S', full: 'Sábado' },
  { value: '0', short: 'D', full: 'Domingo' },
] as const;

/** Ícones do DS que servem de imagem da Tarefa (ADR-0018: sem upload, a biblioteca de ícones). */
export const TASK_ICONS = [
  'estrela',
  'escola',
  'casa',
  'manha',
  'tarde',
  'noite',
  'play',
  'som',
  'familia',
  'presente',
  'chat',
  'foco',
] as const satisfies readonly IconName[];

const ICON_LABELS: Record<(typeof TASK_ICONS)[number], string> = {
  estrela: 'Estrela',
  escola: 'Escola',
  casa: 'Casa',
  manha: 'Sol da manhã',
  tarde: 'Sol da tarde',
  noite: 'Lua',
  play: 'Brincar',
  som: 'Música',
  familia: 'Família',
  presente: 'Presente',
  chat: 'Conversa',
  foco: 'Foco',
};

export const taskIconOptions = TASK_ICONS.map((icon) => ({
  value: icon,
  label: ICON_LABELS[icon],
}));

export function isTaskIcon(
  value: string,
): value is (typeof TASK_ICONS)[number] {
  return (TASK_ICONS as readonly string[]).includes(value);
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

export function describeRecurrence(recurrence: Recurrence): string {
  switch (recurrence.kind) {
    case 'once':
      return `Só em ${dateFormat.format(new Date(`${recurrence.date}T00:00:00Z`))}`;
    case 'daily':
      return 'Todo dia';
    case 'weekly': {
      const names = WEEKDAYS.filter((day) =>
        recurrence.weekdays.some((weekday) => String(weekday) === day.value),
      ).map((day) => day.full.toLowerCase());
      if (
        names.length === 5 &&
        !recurrence.weekdays.includes(0) &&
        !recurrence.weekdays.includes(6)
      )
        return 'Segunda a sexta';
      if (names.length > 1)
        return capitalize(`${names.slice(0, -1).join(', ')} e ${names.at(-1)}`);
      // Sábado e domingo são masculinos: "todo domingo", mas "toda segunda".
      const weekend =
        recurrence.weekdays.includes(0) || recurrence.weekdays.includes(6);
      return `${weekend ? 'Todo' : 'Toda'} ${names[0] ?? ''}`;
    }
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeSchedule(schedule: Schedule | null): string | null {
  return schedule ? `${schedule.start} às ${schedule.end}` : null;
}

export function describeTiming(timing: TaskTiming): string | null {
  switch (timing.kind) {
    case 'none':
      return null;
    case 'guided':
      return `Guiada, ${timing.durationMinutes} min${timing.minimumTime ? ', tempo todo' : ''}`;
    case 'max':
      return `Até ${timing.limitMinutes} min`;
  }
}

export function describeConfirmation(confirmation: ConfirmationMode): string {
  switch (confirmation.kind) {
    case 'guardian':
      return 'Um responsável confirma';
    case 'autonomous':
      return 'Ela mesma confirma';
    case 'by-level':
      return `Sozinha a partir de ${LEVEL_LABELS[confirmation.level]}`;
  }
}

export function seedsLabel(seeds: number): string {
  return seeds === 1 ? '1 semente' : `${seeds} sementes`;
}

/** Tarefa como as telas a mostram: a definição que vale a partir de agora (a última revisão). */
export interface TaskView extends Omit<TaskRevision, 'effectiveFrom'> {
  readonly id: string;
  readonly childId: string;
  readonly position: number;
}

export function toTaskView(task: Task): TaskView {
  const definition = currentDefinition(task);
  return {
    id: task.id,
    childId: task.childId,
    position: task.position,
    title: definition.title,
    icon: definition.icon,
    skill: definition.skill,
    steps: definition.steps,
    recurrence: definition.recurrence,
    period: definition.period,
    schedule: definition.schedule,
    timing: definition.timing,
    confirmation: definition.confirmation,
    seeds: definition.seeds,
    childCanReorder: definition.childCanReorder,
  };
}
