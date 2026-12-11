import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { defaultThemeId, toCss } from '@rotininha/design-tokens';
import { fontFaces, fontVariableClasses } from './fonts';
import './global.css';

export const metadata: Metadata = {
  title: 'Rotininha',
  description: 'A rotina da família e da escola num só lugar.',
};

// Tokens do design system viram variáveis CSS com os mesmos nomes do DS (ADR-0005, ADR-0011).
const tokensCss = toCss({ faces: fontFaces });

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" data-theme={defaultThemeId} className={fontVariableClasses}>
      <head>
        <style>{tokensCss}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
