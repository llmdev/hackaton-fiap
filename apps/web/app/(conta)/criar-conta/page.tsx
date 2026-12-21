import { SignUpPage } from '@/pages/sign-up';
import { checkInviteFromLink, redirectIfSignedIn } from '@/server/session';

export { signUpMetadata as metadata } from '@/pages/sign-up';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await redirectIfSignedIn();
  const { convite } = await searchParams;
  const { invite, problem } = await checkInviteFromLink(typeof convite === 'string' ? convite : undefined);
  return <SignUpPage invite={invite} inviteProblem={problem} />;
}
