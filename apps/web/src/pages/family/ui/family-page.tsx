import type { Metadata } from 'next';
import { Card } from '@rotininha/ui-web';
import { InviteGenerator } from '@/features/create-invite';
import styles from './family-page.module.css';

export const familyMetadata: Metadata = { title: 'Família · Rotininha' };

export interface FamilyPageProps {
  familyName: string;
  guardians: readonly { id: string; name: string; joinedAt: Date }[];
  /** Quem está vendo a página, para marcar "você" na lista. */
  currentGuardianId: string;
}

const joinedFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

/** Família (protótipo Painel): Responsáveis e Convite. O cadastro de Crianças chega na #15. */
export function FamilyPage({ familyName, guardians, currentGuardianId }: FamilyPageProps) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{familyName}</h1>
        <p className={styles.lead}>Todo responsável tem as mesmas permissões e vê todo o histórico.</p>
      </header>

      <section className={styles.section} aria-labelledby="responsaveis">
        <h2 id="responsaveis" className={styles.sectionTitle}>
          Responsáveis
        </h2>
        <Card as="div" padding="none">
          <ul className={styles.list}>
            {guardians.map((guardian) => (
              <li key={guardian.id} className={styles.row}>
                <span className={styles.avatar} aria-hidden="true">
                  {guardian.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className={styles.person}>
                  <span className={styles.name}>
                    {guardian.name}
                    {guardian.id === currentGuardianId && <span className={styles.you}> (você)</span>}
                  </span>
                  <span className={styles.since}>Na família desde {joinedFormat.format(guardian.joinedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className={styles.section} aria-labelledby="convidar">
        <h2 id="convidar" className={styles.sectionTitle}>
          Convidar outro responsável
        </h2>
        <p className={styles.lead}>
          Gere um código e mande para a pessoa pelo app de mensagens que vocês já usam. Ela cria a própria conta e entra na
          família.
        </p>
        <InviteGenerator />
      </section>
    </div>
  );
}
