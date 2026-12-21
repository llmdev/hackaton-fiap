import { redirect } from 'next/navigation';
import { getSessionPerson, ROUTES } from '@/server/session';

// Link do Convite: quem não tem conta cria uma; quem já entrou e não tem Família aceita na hora.
export default async function Page({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const code = encodeURIComponent(codigo);
  const person = await getSessionPerson();
  if (!person) redirect(`/criar-conta?convite=${code}`);
  redirect(person.membership ? ROUTES.home : `${ROUTES.createFamily}?convite=${code}`);
}
