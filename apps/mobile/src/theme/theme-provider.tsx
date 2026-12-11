import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createNativeTheme, type NativeTheme, type NativeThemeOptions } from '@rotininha/design-tokens';

// Tema do design system Rotininha (ADR-0011). Cada criança escolhe tema, tamanho de fonte e fonte facilitada;
// por enquanto as preferências vêm por props, e no futuro virão do perfil.

const ThemeContext = createContext<NativeTheme>(createNativeTheme());

export function ThemeProvider({ children, ...options }: NativeThemeOptions & { children: ReactNode }) {
  const { themeId, fontScale, reading } = options;
  const theme = useMemo(() => createNativeTheme({ themeId, fontScale, reading }), [themeId, fontScale, reading]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): NativeTheme {
  return useContext(ThemeContext);
}
