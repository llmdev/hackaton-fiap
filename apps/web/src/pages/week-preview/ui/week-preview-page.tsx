import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, Icon, Notice, buttonClassName } from '@rotininha/ui-web';
import styles from './week-preview-page.module.css';

export const weekPreviewMetadata: Metadata = {
  title: 'Semana | Rotininha',
};

/**
 * Tela "Semana" do responsável, ainda sem dados: mostra o layout e os estados vazios.
 * A agenda de verdade (protótipo Painel) entra com as features de tarefa.
 */
export function WeekPreviewPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>A semana da família</h1>
          <p className={styles.lead}>Planeje as tarefas e acompanhe o dia de cada criança.</p>
        </div>
        <Link href="/tarefas/nova" className={buttonClassName()}>
          <Icon name="mais" size="sm" />
          Nova tarefa
        </Link>
      </header>

      <section aria-labelledby="esperando" className={styles.section}>
        <h2 id="esperando" className={styles.sectionTitle}>
          Esperando você
        </h2>
        <Card>
          <p className={styles.empty}>Nada esperando você agora.</p>
        </Card>
      </section>

      <section aria-labelledby="agenda" className={styles.section}>
        <h2 id="agenda" className={styles.sectionTitle}>
          Agenda
        </h2>
        <Notice title="Nenhuma tarefa nesta semana">
          Crie a primeira tarefa e ela aparece aqui, no dia e no período certos.
        </Notice>
      </section>
    </div>
  );
}
