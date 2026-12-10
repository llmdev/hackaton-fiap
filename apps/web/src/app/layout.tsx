import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { toCssRootBlock } from '@rotininha/design-tokens';
import './global.css';

export const metadata: Metadata = {
  title: 'Rotininha',
  description: 'Rotininha',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        {/* Tokens de design viram variáveis CSS (ADR-0005). */}
        <style>{toCssRootBlock()}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
