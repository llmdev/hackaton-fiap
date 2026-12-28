import type { Metadata } from 'next';
import Link from 'next/link';
import type { ChildPreferences } from '@rotininha/core';
import { buttonClassName } from '@rotininha/ui-web';
import { PreferencesForm, savePreferencesAction } from '@/features/edit-preferences';
import styles from './child-preferences-page.module.css';

export const childPreferencesMetadata: Metadata = { title: 'Acessibilidade · Rotininha' };

export interface ChildPreferencesPageProps {
  child: { id: string; nickname: string };
  preferences: ChildPreferences;
}

/** Preferências de acessibilidade de uma Criança (ADR-0022), aberta pela edição da Criança. */
export function ChildPreferencesPage({ child, preferences }: ChildPreferencesPageProps) {
  return (
    <div className={styles.page}>
      <div>
        <Link href={`/familia/criancas/${encodeURIComponent(child.id)}`} className={buttonClassName({ variant: 'quiet', size: 'sm' })}>
          Voltar para {child.nickname}
        </Link>
      </div>
      <PreferencesForm
        action={savePreferencesAction.bind(null, child.id)}
        nickname={child.nickname}
        preferences={preferences.preferences}
        signInWithoutPattern={preferences.signInWithoutPattern ?? false}
      />
    </div>
  );
}
