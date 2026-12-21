import { redirect } from 'next/navigation';
import { getSessionPerson, ROUTES } from '@/server/session';

// A raiz leva cada pessoa para onde ela deve estar: entrar, criar a Família ou a Semana.
export default async function HomePage() {
  const person = await getSessionPerson();
  if (!person) redirect(ROUTES.signIn);
  redirect(person.membership ? ROUTES.home : ROUTES.createFamily);
}
