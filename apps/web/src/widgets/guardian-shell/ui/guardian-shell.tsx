'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId, useState, type ReactNode } from 'react';
import { Icon, Logo } from '@rotininha/ui-web';
import { guardianNavItems, isNavItemActive, type GuardianNavId } from '../model/nav-items.ts';
import styles from './guardian-shell.module.css';

export interface GuardianShellProps {
  children: ReactNode;
  /** Quantas coisas esperam o responsável em cada item (ex.: confirmações). Zero ou ausente não mostra nada. */
  counts?: Partial<Record<GuardianNavId, number>>;
  /** Quem está na sessão, mostrado no pé do menu. */
  person?: { name: string; familyName: string };
  /** Ações da conta no pé do menu (ex.: o botão de sair, que vem de uma feature). */
  accountActions?: ReactNode;
}

/**
 * Layout autenticado do responsável (protótipo Painel): menu lateral fixo no desktop e,
 * em telas estreitas, uma barra no topo com o menu recolhível.
 */
export function GuardianShell({ children, counts = {}, person, accountActions }: GuardianShellProps) {
  // Nulo só fora do App Router (ex.: página de erro do Pages Router); aí nenhum item fica ativo.
  const pathname = usePathname() ?? '';
  // O menu recolhível guarda a página em que foi aberto: ao navegar, ele fecha sozinho.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuOpen = openOn === pathname;
  const navId = useId();

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#conteudo">
        Pular para o conteúdo
      </a>

      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <Link href="/semana" className={styles.brandLink}>
            <Logo />
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => setOpenOn(menuOpen ? null : pathname)}
          >
            {menuOpen ? 'Fechar menu' : 'Menu'}
          </button>
        </div>

        <nav id={navId} aria-label="Principal" className={styles.nav} data-open={menuOpen}>
          <ul className={styles.navList}>
            {guardianNavItems.map((item) => {
              const active = isNavItemActive(item, pathname);
              const count = counts[item.id] ?? 0;
              return (
                <li key={item.id}>
                  <Link href={item.href} className={styles.navLink} aria-current={active ? 'page' : undefined}>
                    <Icon name={item.icon} />
                    <span className={styles.navLabel}>{item.label}</span>
                    {count > 0 && (
                      <span className={styles.badge} aria-label={`${count} esperando você`}>
                        {count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {(person || accountActions) && (
          <div className={styles.account} data-open={menuOpen}>
            {person && (
              <p className={styles.person}>
                <span className={styles.personName}>{person.name}</span>
                <span className={styles.familyName}>{person.familyName}</span>
              </p>
            )}
            {accountActions}
          </div>
        )}
      </aside>

      <main id="conteudo" tabIndex={-1} className={styles.main}>
        {children}
      </main>
    </div>
  );
}
