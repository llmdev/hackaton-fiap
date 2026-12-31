import type { DayItemDto } from '@rotininha/contracts';
import type { AvatarTone } from '@rotininha/ui-mobile';

export type Period = DayItemDto['period'];

/** Ordem dos períodos na linha do tempo. */
export const PERIOD_ORDER: readonly Period[] = ['morning', 'afternoon', 'evening'];

/** Nome do período como a criança lê. */
export const PERIOD_LABELS: Record<Period, string> = { morning: 'Manhã', afternoon: 'Tarde', evening: 'Noite' };

/** Cor do período no design system (`manha`, `tarde`, `noite` e as variações `-soft` e `-ink`). */
export const PERIOD_TONES: Record<Period, AvatarTone> = { morning: 'manha', afternoon: 'tarde', evening: 'noite' };

/** Cumprimento conforme o período de agora. */
export const GREETINGS: Record<Period, string> = { morning: 'Bom dia', afternoon: 'Boa tarde', evening: 'Boa noite' };
