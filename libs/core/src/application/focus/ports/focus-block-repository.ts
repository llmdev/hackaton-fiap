import type { FocusBlock } from '../../../domain/focus/entities/focus-block.ts';
import type { CalendarDate } from '../../../domain/shared/calendar-date.ts';

/** Blocos de foco das Sessões de foco das crianças. */
export interface FocusBlockRepository {
  save(block: FocusBlock): Promise<void>;
  findById(id: string): Promise<FocusBlock | null>;
  /** Blocos da criança começados de `from` a `to` (datas de America/Sao_Paulo), inclusive. */
  listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<FocusBlock[]>;
}
