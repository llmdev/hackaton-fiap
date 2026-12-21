import { ResetPasswordPage } from '@/pages/reset-password';

export { resetPasswordMetadata as metadata } from '@/pages/reset-password';

// O Better Auth redireciona o link do e-mail para cá com ?token=… ou, se o link não vale, com ?error=INVALID_TOKEN.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token, error } = await searchParams;
  const valid = typeof token === 'string' && token !== '' && error === undefined;
  return <ResetPasswordPage token={valid ? token : null} />;
}
