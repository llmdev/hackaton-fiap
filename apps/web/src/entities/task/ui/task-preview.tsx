import type { Period, Skill } from '@rotininha/core';
import { Icon, type IconName } from '@rotininha/ui-web';
import {
  PERIOD_LABELS,
  PERIOD_TONES,
  SKILL_LABELS,
  seedsLabel,
} from '../model/task-labels.ts';
import styles from './task-preview.module.css';

export interface TaskPreviewProps {
  title: string;
  icon: IconName;
  skill: Skill;
  period: Period;
  /** "07:30", quando a Tarefa tem horário. */
  time: string | null;
  seeds: number;
  stepCount: number;
  /** Ex.: "Guiada, 20 min". */
  timing: string | null;
}

/** Cartão da Tarefa como a criança vê no Meu dia (protótipo Nova tarefa, "Como a criança vê"). */
export function TaskPreview({
  title,
  icon,
  skill,
  period,
  time,
  seeds,
  stepCount,
  timing,
}: TaskPreviewProps) {
  const tone = PERIOD_TONES[period];
  return (
    <article className={styles.card} data-tone={tone}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name={icon} size="lg" />
      </span>
      <div className={styles.body}>
        <span className={styles.when}>
          <Icon name={tone} size="sm" />
          {time ?? PERIOD_LABELS[period]}
        </span>
        <strong className={styles.title}>{title}</strong>
        <span className={styles.meta}>
          {SKILL_LABELS[skill]}
          {stepCount > 0 &&
            `, ${stepCount === 1 ? '1 etapa' : `${stepCount} etapas`}`}
          {timing && `, ${timing.toLowerCase()}`}
        </span>
      </div>
      <span className={styles.seeds}>
        <Icon name="semente" size="sm" />
        {seedsLabel(seeds)}
      </span>
    </article>
  );
}
