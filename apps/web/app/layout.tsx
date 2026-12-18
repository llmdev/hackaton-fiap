import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { htmlAttributes, tokensCss } from '@/providers';

export const metadata: Metadata = {
  title: 'Rotininha',
  description: 'A rotina da família e da escola num só lugar.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html {...htmlAttributes}>
      <head>
        <style>{tokensCss}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
