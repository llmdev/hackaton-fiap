import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createNativeTheme, type NativeTheme, type NativeThemeOptions } from '@rotininha/design-tokens';

// Tema do design system Rotininha (ADR-0011, ADR-0014). Cada criança escolhe tema, tamanho de fonte e fonte facilitada;
// por enquanto as preferências vêm por props, e depois virão do perfil (ADR-0022).

const ThemeContext = createContext<NativeTheme>(createNativeTheme());

export type ThemeProviderProps = NativeThemeOptions & { children: ReactNode };

export function ThemeProvider({ children, themeId, fontScale, reading }: ThemeProviderProps) {
  const theme = useMemo(() => createNativeTheme({ themeId, fontScale, reading }), [themeId, fontScale, reading]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** Tema atual: cores, espaços, raios, tamanhos e estilos de texto, prontos para `StyleSheet`. */
export function useTheme(): NativeTheme {
  return useContext(ThemeContext);
}

/**
 * Cria os estilos de um componente a partir do tema, recalculando só quando o tema muda.
 * Declare a fábrica fora do componente, para ela ser estável.
 */
export function useThemedStyles<T>(factory: (theme: NativeTheme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
