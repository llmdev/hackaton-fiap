import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClassName } from '@rotininha/ui-web';
import type { Family } from '@rotininha/core';
import { toFamilyView } from '@/entities/family';
import { FamilyForm, editFamilyAction } from '@/features/edit-family';
import styles from './family-editor-page.module.css';

export const familyEditorMetadata: Metadata = { title: 'Editar família · Rotininha' };

export interface FamilyEditorPageProps {
  family: Pick<Family, 'name' | 'photoKey'>;
}

const FAMILY_HREF = '/familia';

/** Editar o nome e a foto da Família. */
export function FamilyEditorPage({ family }: FamilyEditorPageProps) {
  return (
    <div className={styles.page}>
      <div>
        <Link href={FAMILY_HREF} className={buttonClassName({ variant: 'quiet', size: 'sm' })}>
          Voltar para a família
        </Link>
      </div>
      <FamilyForm action={editFamilyAction} family={toFamilyView(family)} cancelHref={FAMILY_HREF} />
    </div>
  );
}
