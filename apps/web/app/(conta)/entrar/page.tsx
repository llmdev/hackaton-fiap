import { SignInPage } from '@/pages/sign-in';
import { redirectIfSignedIn } from '@/server/session';

export { signInMetadata as metadata } from '@/pages/sign-in';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await redirectIfSignedIn();
  const { senha } = await searchParams;
  return <SignInPage passwordChanged={senha === 'trocada'} />;
}
