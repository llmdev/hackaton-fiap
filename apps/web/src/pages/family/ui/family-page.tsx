import type { Metadata } from 'next';
import Link from 'next/link';
import { Avatar, Icon, Notice, buttonClassName } from '@rotininha/ui-web';
import type { Child, Family } from '@rotininha/core';
import { ChildAvatar, toChildView } from '@/entities/child';
import { FamilyAvatar, toFamilyView } from '@/entities/family';
import { toGuardianView } from '@/entities/guardian';
import { InviteGenerator } from '@/features/create-invite';
import { RemoveGuardianButton, canRemoveGuardian, removeGuardianAction } from '@/features/remove-guardian';
import styles from './family-page.module.css';

export const familyMetadata: Metadata = { title: 'Família · Rotininha' };

export interface FamilyPageProps {
  family: Pick<Family, 'name' | 'photoKey' | 'guardians'>;
  /** Quem está vendo a página, para marcar "você" na lista. */
  currentGuardianId: string;
  familyChildren: readonly Child[];
  /** Acabou de excluir uma Criança: mostra o aviso no topo. */
  childDeleted?: boolean;
  /** Acabou de remover um Responsável: mostra o aviso no topo. */
  guardianRemoved?: boolean;
}

/** Família (protótipo, tela Família e crianças): Crianças, Responsáveis e Convite. */
export function FamilyPage({ family, currentGuardianId, familyChildren, childDeleted = false, guardianRemoved = false }: FamilyPageProps) {
  const childViews = familyChildren.map(toChildView);
  const familyView = toFamilyView(family);
  const guardians = family.guardians.map((guardian) => toGuardianView(guardian, currentGuardianId));
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <FamilyAvatar family={familyView} size="xl" />
        <div className={styles.heading}>
          <h1 className={styles.title}>{familyView.name}</h1>
          <p className={styles.lead}>Todo responsável tem as mesmas permissões e vê todo o histórico.</p>
          <div className={styles.headerActions}>
            <Link href="/familia/editar" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
              Editar família
            </Link>
            <Link href="/familia/historico" className={buttonClassName({ variant: 'quiet', size: 'sm' })}>
              Ver histórico
            </Link>
          </div>
        </div>
      </header>

      {guardianRemoved && (
        <Notice tone="success" title="O responsável saiu da família" className={styles.panelWidth}>
          A remoção ficou registrada no histórico.
        </Notice>
      )}

      {childDeleted && (
        <Notice tone="success" title="O cadastro foi excluído" className={styles.panelWidth}>
          Apagamos o cadastro, o histórico e as fotos. Não dá para desfazer.
        </Notice>
      )}

      <section className={styles.panel} aria-labelledby="criancas">
        <div className={styles.panelHead}>
          <h2 id="criancas" className={styles.panelTitle}>
            Crianças
          </h2>
          <Link href="/familia/criancas/nova" className={buttonClassName({ size: 'sm' })}>
            <Icon name="mais" size="sm" />
            Cadastrar criança
          </Link>
        </div>
        {childViews.length > 0 ? (
          <ul className={styles.list}>
            {childViews.map((child) => (
              <li key={child.id} className={styles.row}>
                <ChildAvatar child={child} />
                <span className={styles.person}>
                  <strong>{child.nickname}</strong>
                  <span className={styles.meta}>
                    Nasceu em {child.birthYear}
                    {child.photoUrl && '. Com foto'}
                  </span>
                </span>
                <Link
                  href={`/familia/criancas/${encodeURIComponent(child.id)}`}
                  className={buttonClassName({ variant: 'secondary', size: 'sm' })}
                  aria-label={`Editar ${child.nickname}`}
                >
                  Editar
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.lead}>Cadastre a primeira criança para montar a rotina dela.</p>
        )}
        <p className={styles.note}>Guardamos só o apelido, o ano de nascimento e o avatar ou a foto. Nada de nome completo, documento ou escola.</p>
      </section>

      <section className={styles.panel} aria-labelledby="responsaveis">
        <h2 id="responsaveis" className={styles.panelTitle}>
          Responsáveis
        </h2>
        <ul className={styles.list}>
          {guardians.map((guardian) => (
            <li key={guardian.id} className={styles.row}>
              <Avatar name={guardian.name} tone="manha" />
              <span className={styles.person}>
                <strong>
                  {guardian.name}
                  {guardian.isMe && ' (você)'}
                </strong>
                <span className={styles.meta}>{guardian.joinedLabel}</span>
              </span>
              {canRemoveGuardian(guardians.length, guardian.isMe) && (
                <RemoveGuardianButton guardianId={guardian.id} guardianName={guardian.name} action={removeGuardianAction} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.panel} aria-labelledby="convidar">
        <h2 id="convidar" className={styles.panelTitle}>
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
