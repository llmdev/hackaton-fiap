import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccessibilityPreferencesProvider, ThemeProvider } from '@rotininha/ui-mobile';
import { PreferencesProvider, statusBarStyle, toThemeOptions, usePreferences } from '../entities/preferences/index.ts';
import { AccessProvider } from '../shared/session/index.ts';
import { fontSources } from './fonts.ts';

/**
 * Camada `app` do FSD (ADR-0023): tudo que envolve o app inteiro.
 * Espera as fontes do design system carregarem antes de desenhar a primeira tela. O AccessProvider
 * guarda o vínculo do aparelho e a sessão (ADR-0017); as preferências da Criança da sessão viram o tema
 * e os ajustes de acessibilidade (ADR-0022, ADR-0033).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [fontsLoaded] = useFonts(fontSources);
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AccessProvider>
        <PreferencesProvider>
          <ChildTheme>{children}</ChildTheme>
        </PreferencesProvider>
      </AccessProvider>
    </SafeAreaProvider>
  );
}

/** Aplica as preferências: tema, fonte, modo simples, som e movimento reduzido. */
function ChildTheme({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();
  const theme = toThemeOptions(preferences);
  return (
    <ThemeProvider {...theme}>
      <AccessibilityPreferencesProvider simpleMode={preferences.simpleMode} sound={preferences.sound} reducedMotion={preferences.reducedMotion}>
        <StatusBar style={statusBarStyle(theme.themeId)} />
        {children}
      </AccessibilityPreferencesProvider>
    </ThemeProvider>
  );
}
