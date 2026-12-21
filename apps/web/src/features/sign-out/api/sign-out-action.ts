'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { ROUTES } from '@/server/session';

/** Encerra a sessão e apaga o cookie. */
export async function signOutAction(): Promise<void> {
  await getServer().accounts.signOut(await headers());
  redirect(ROUTES.signIn);
}
