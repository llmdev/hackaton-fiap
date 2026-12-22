import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClassName } from '@rotininha/ui-web';
import type { FamilyHistoryEntry } from '@rotininha/core';
import { toHistoryDays } from '@/entities/family';
import styles from './family-history-page.module.css';

export const familyHistoryMetadata: Metadata = { title: 'Histórico da família · Rotininha' };

export interface FamilyHistoryPageProps {
  entries: readonly FamilyHistoryEntry[];
  /** Quem está vendo, que aparece como "Você". */
  currentGuardianId: string;
}

/**
 * Histórico da Família, do mais recente para o mais antigo, agrupado por dia. Todo Responsável vê tudo,
 * inclusive o que aconteceu antes de entrar (CA-002-04) e o que foi feito por quem já saiu (CA-002-06).
 */
export function FamilyHistoryPage({ entries, currentGuardianId }: FamilyHistoryPageProps) {
  const days = toHistoryDays(entries, currentGuardianId);
  return (
    <div className={styles.page}>
      <div>
        <Link href="/familia" className={buttonClassName({ variant: 'quiet', size: 'sm' })}>
          Voltar para a família
        </Link>
      </div>
      <header className={styles.header}>
        <h1 className={styles.title}>Histórico da família</h1>
        <p className={styles.lead}>Quem criou, convidou, entrou, editou ou saiu. Todo responsável vê tudo, inclusive o que veio antes de entrar.</p>
      </header>

      {days.length === 0 ? (
        <p className={styles.lead}>Nada registrado ainda.</p>
      ) : (
        days.map((day) => (
          <section key={day.day} className={styles.day} aria-label={day.day}>
            <h2 className={styles.dayTitle}>{day.day}</h2>
            <ol className={styles.timeline}>
              {day.entries.map((entry) => (
                <li key={entry.id} className={styles.entry}>
                  <time className={styles.time} dateTime={entry.dateTime}>
                    {entry.time}
                  </time>
                  <span className={styles.text}>{entry.text}</span>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
    </div>
  );
}
