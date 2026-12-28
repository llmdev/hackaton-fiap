import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/client';
import * as SecureStore from 'expo-secure-store';
import { API_URL, APP_SCHEME } from '../config/index.ts';

/**
 * Cliente do Better Auth no app (ADR-0017): o plugin do Expo guarda o cookie da sessão no SecureStore e
 * o manda em cada pedido. O mesmo cookie serve para a sessão do Responsável e para a da Criança, uma de
 * cada vez: o aparelho nunca guarda as duas.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [expoClient({ scheme: APP_SCHEME, storagePrefix: 'rotininha', storage: SecureStore })],
});
