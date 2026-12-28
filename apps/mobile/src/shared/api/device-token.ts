import * as SecureStore from 'expo-secure-store';

// Token do Aparelho vinculado (ADR-0028). Fica só no SecureStore do aparelho; o servidor guarda o hash.
const KEY = 'rotininha_device_token';

export async function readDeviceToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY);
}

export async function saveDeviceToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearDeviceToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
