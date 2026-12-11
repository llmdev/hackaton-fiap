import localFont from 'next/font/local';
import { Lexend, Nunito } from 'next/font/google';

// Fontes do design system Rotininha (ADR-0011): Poppins (títulos), Nunito (interface), Lexend (leitura facilitada).
// Os pesos seguem o tokens.json; os arquivos da Poppins vêm do próprio design system.

export const poppins = localFont({
  src: [
    { path: '../../../../libs/design-tokens/fonts/Poppins-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../../../../libs/design-tokens/fonts/Poppins-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
});

export const nunito = Nunito({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

export const lexend = Lexend({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-lexend',
  display: 'swap',
});

/** Liga as pilhas de fonte dos tokens às fontes carregadas pelo Next.js. */
export const fontFaces = {
  display: 'var(--font-poppins)',
  sans: 'var(--font-nunito)',
  leitura: 'var(--font-lexend)',
} as const;

export const fontVariableClasses = [poppins.variable, nunito.variable, lexend.variable].join(' ');
