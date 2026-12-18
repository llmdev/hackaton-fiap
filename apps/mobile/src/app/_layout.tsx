import { Stack } from 'expo-router';
import { AppProviders } from '../providers/index.ts';

// Roteador do Expo Router (ADR-0004, ADR-0023): só compõe providers e pages.
export default function RootLayout() {
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
