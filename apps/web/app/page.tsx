import { redirect } from 'next/navigation';

// Enquanto não há login (issue de autenticação), a raiz leva direto à área do responsável.
export default function HomePage() {
  redirect('/semana');
}
