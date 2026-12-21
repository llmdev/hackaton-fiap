import { CreateFamilyPage } from '@/pages/create-family';
import { requirePersonWithoutFamily } from '@/server/session';

export { createFamilyMetadata as metadata } from '@/pages/create-family';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const person = await requirePersonWithoutFamily();
  const { convite } = await searchParams;
  return <CreateFamilyPage personName={person.user.name} inviteCode={typeof convite === 'string' ? convite : undefined} />;
}
