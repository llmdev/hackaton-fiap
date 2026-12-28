import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@rotininha/ui-mobile';
import { AccessProvider } from '../shared/session/index.ts';
import { fontSources } from './fonts.ts';

/**
 * Camada `app` do FSD (ADR-0023): tudo que envolve o app inteiro.
 * Espera as fontes do design system carregarem antes de desenhar a primeira tela. O AccessProvider
 * guarda o vínculo do aparelho e a sessão (ADR-0017).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [fontsLoaded] = useFonts(fontSources);
  if (!fontsLoaded) return null;

  // Por enquanto o tema é fixo; depois virá das preferências da criança (ADR-0022).
  return (
    <SafeAreaProvider>
      <ThemeProvider themeId="sol">
        <StatusBar style="dark" />
        <AccessProvider>{children}</AccessProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
