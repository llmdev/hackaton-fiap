import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon, buttonClassName } from '@rotininha/ui-web';
import type { Child } from '@rotininha/core';
import { toChildView } from '@/entities/child';
import { DeleteChildSection, deleteChildAction } from '@/features/delete-child';
import { ChildForm, saveChildAction } from '@/features/save-child';
import styles from './child-editor-page.module.css';

export const newChildMetadata: Metadata = { title: 'Cadastrar criança · Rotininha' };
export const editChildMetadata: Metadata = { title: 'Editar criança · Rotininha' };

export interface ChildEditorPageProps {
  /** Criança em edição; ausente no cadastro. */
  child?: Child | null;
  currentYear: number;
}

const FAMILY_HREF = '/familia';

/**
 * Cadastrar ou editar Criança (protótipo, tela Família e crianças). A exclusão e o atalho para as
 * Preferências de acessibilidade aparecem só na edição.
 */
export function ChildEditorPage({ child: entity = null, currentYear }: ChildEditorPageProps) {
  const child = entity ? toChildView(entity) : null;
  return (
    <div className={styles.page}>
      <div className={styles.actions}>
        <Link href={FAMILY_HREF} className={buttonClassName({ variant: 'quiet', size: 'sm' })}>
          Voltar para a família
        </Link>
        {child && (
          <Link href={`/familia/criancas/${encodeURIComponent(child.id)}/preferencias`} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
            <Icon name="acessibilidade" size="sm" />
            Acessibilidade
          </Link>
        )}
      </div>
      <ChildForm action={saveChildAction.bind(null, child?.id ?? null)} child={child} currentYear={currentYear} cancelHref={FAMILY_HREF}>
        {child && <DeleteChildSection nickname={child.nickname} action={deleteChildAction.bind(null, child.id)} />}
      </ChildForm>
    </div>
  );
}
