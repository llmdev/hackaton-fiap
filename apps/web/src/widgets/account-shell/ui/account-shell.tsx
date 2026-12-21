import type { ReactNode } from 'react';
import { Logo } from '@rotininha/ui-web';
import styles from './account-shell.module.css';

export interface AccountShellProps {
  children: ReactNode;
}

/**
 * Moldura das telas de conta do Responsável (protótipo WebLogin): painel da marca com os três
 * sóis do dia e, ao lado, a coluna do formulário. Em telas estreitas o painel vira uma faixa no topo.
 */
export function AccountShell({ children }: AccountShellProps) {
  return (
    <div className={styles.shell}>
      <section className={styles.brand} aria-hidden="true">
        <Logo className={styles.logo} />
        <div className={styles.statement}>
          <div className={styles.day}>
            <span className={`${styles.sun} ${styles.morning}`} />
            <span className={`${styles.sun} ${styles.afternoon}`} />
            <span className={`${styles.sun} ${styles.night}`} />
          </div>
          <p className={styles.promise}>A rotina da família, combinada entre vocês e feita no ritmo de cada criança.</p>
        </div>
        <p className={styles.motto}>Manhã, tarde e noite, sem punição.</p>
      </section>

      <main className={styles.main}>
        <div className={styles.column}>{children}</div>
      </main>
    </div>
  );
}
