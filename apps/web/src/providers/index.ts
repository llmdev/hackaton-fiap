// Camada `app` do FSD no web, chamada `providers` (ADR-0023): fontes, tokens e estilos globais.
import { defaultThemeId, toCss } from '@rotininha/design-tokens';
import { fontFaces, fontVariableClasses } from './fonts.ts';
import './global.css';

/** Tokens do design system como variáveis CSS, com os mesmos nomes do DS (ADR-0005, ADR-0011). */
export const tokensCss = toCss({ faces: fontFaces });

/** Atributos do `<html>`: tema e classes das fontes carregadas pelo Next.js. */
export const htmlAttributes = {
  lang: 'pt-BR',
  'data-theme': defaultThemeId,
  className: fontVariableClasses,
} as const;
