import type { ReactElement } from 'react';
import { render, type RenderResult } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { ThemeId } from '@rotininha/design-tokens';
import { ThemeProvider } from '../lib/theme/theme-provider.tsx';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

/** Renderiza com o tema e a área segura, como no app. */
export function renderWithTheme(ui: ReactElement, themeId: ThemeId = 'sol'): Promise<RenderResult> {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider themeId={themeId}>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );
}
