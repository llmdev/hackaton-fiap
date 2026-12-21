import type { Metadata } from 'next';
import { AcceptInviteForm } from '@/features/accept-invite';
import { CreateFamilyForm } from '@/features/create-family';
import { SignOutButton } from '@/features/sign-out';
import styles from '@/shared/ui/account-form.module.css';
import { AccountShell } from '@/widgets/account-shell';
import pageStyles from './create-family-page.module.css';

export const createFamilyMetadata: Metadata = { title: 'Sua família · Rotininha' };

export interface CreateFamilyPageProps {
  /** Primeiro nome de quem acabou de criar a conta. */
  personName: string;
  /** Código vindo do link de um Convite. */
  inviteCode?: string;
}

/** Primeiro acesso: criar a Família ou entrar na de outro Responsável pelo código do Convite. */
export function CreateFamilyPage({ personName, inviteCode }: CreateFamilyPageProps) {
  const firstName = personName.trim().split(/\s+/)[0] ?? personName;
  return (
    <AccountShell>
      <h1 className={styles.title}>Olá, {firstName}! Falta a família.</h1>
      <p className={styles.lead}>Crie a sua família ou entre na de outro responsável com o código do convite.</p>

      {inviteCode ? (
        <>
          <AcceptInviteForm defaultCode={inviteCode} />
          <section className={pageStyles.option} aria-labelledby="nova-familia">
            <h2 id="nova-familia" className={pageStyles.optionTitle}>
              Prefere criar uma família nova?
            </h2>
            <CreateFamilyForm />
          </section>
        </>
      ) : (
        <>
          <CreateFamilyForm />
          <section className={pageStyles.option} aria-labelledby="tenho-convite">
            <h2 id="tenho-convite" className={pageStyles.optionTitle}>
              Recebeu um convite?
            </h2>
            <AcceptInviteForm />
          </section>
        </>
      )}

      <SignOutButton className={pageStyles.signOut} />
    </AccountShell>
  );
}
