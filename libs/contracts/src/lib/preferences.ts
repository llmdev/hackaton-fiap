import { COLOR_MODES, CONTRASTS, DEFAULT_PREFERENCES, FONT_SIZE_LEVELS, PALETTES } from '@rotininha/core';
import { z } from 'zod';

// Preferências de acessibilidade por Criança (ADR-0022, spec 002). Quem pode mudar o quê (CA-002-12)
// é regra do core: aqui só a forma dos dados.

const OPTION_ERROR = { error: 'Escolha uma das opções da lista.' };

export const fontSizeLevelSchema = z.literal(FONT_SIZE_LEVELS, OPTION_ERROR);
export const contrastSchema = z.enum(CONTRASTS, OPTION_ERROR);
export const colorModeSchema = z.enum(COLOR_MODES, OPTION_ERROR);
export const paletteSchema = z.enum(PALETTES, OPTION_ERROR);

export const accessibilityPreferencesSchema = z.object({
  fontSize: fontSizeLevelSchema,
  contrast: contrastSchema,
  colorMode: colorModeSchema,
  palette: paletteSchema,
  dyslexiaFont: z.boolean(),
  simpleMode: z.boolean(),
  reducedMotion: z.boolean(),
  sound: z.boolean(),
});

export type AccessibilityPreferencesDto = z.infer<typeof accessibilityPreferencesSchema>;

/** As do padrão do core, para o app usar antes de a API responder (e quando não há Criança na sessão). */
export const defaultPreferences: AccessibilityPreferencesDto = DEFAULT_PREFERENCES;

/**
 * GET e PATCH de preferências. `signInWithoutPattern` ("Entrar sem desenho") só vem para o Responsável:
 * a Criança nunca vê esse item.
 */
export const childPreferencesSchema = z.object({
  childId: z.string(),
  preferences: accessibilityPreferencesSchema,
  signInWithoutPattern: z.boolean().optional(),
});

export type ChildPreferencesResponse = z.infer<typeof childPreferencesSchema>;

/**
 * PATCH /api/eu/preferencias: só o que muda. Aceita todas as chaves, inclusive as que a Criança não pode
 * mudar: o core é quem recusa (403 `access.child-preference-not-allowed`). Chave desconhecida é 422.
 */
export const updatePreferencesSchema = accessibilityPreferencesSchema
  .partial()
  .extend({ signInWithoutPattern: z.boolean().optional() })
  .strict();

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

/** Interruptor do formulário: ausente no FormData quer dizer desligado. */
const checkbox = z
  .string()
  .optional()
  .transform((value) => value === 'on');

/**
 * Formulário "Acessibilidade" do web, como chega do FormData (tudo texto). O alto contraste é um
 * interruptor; vira `contrast`.
 */
export const preferencesFormSchema = z
  .object({
    fontSize: z.coerce.number(OPTION_ERROR).pipe(fontSizeLevelSchema),
    colorMode: colorModeSchema,
    palette: paletteSchema,
    highContrast: checkbox,
    dyslexiaFont: checkbox,
    simpleMode: checkbox,
    reducedMotion: checkbox,
    sound: checkbox,
    signInWithoutPattern: checkbox,
  })
  .transform(({ highContrast, ...rest }) => ({ ...rest, contrast: highContrast ? ('high' as const) : ('standard' as const) }));

export type PreferencesFormInput = z.input<typeof preferencesFormSchema>;
export type PreferencesFormOutput = z.output<typeof preferencesFormSchema>;
