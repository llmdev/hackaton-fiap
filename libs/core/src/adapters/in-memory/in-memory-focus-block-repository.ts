import type { FocusBlockRepository } from '../../application/focus/ports/focus-block-repository.ts';
import type { FocusBlock } from '../../domain/focus/entities/focus-block.ts';
import { type CalendarDate, toSaoPauloDate } from '../../domain/shared/calendar-date.ts';

export class InMemoryFocusBlockRepository implements FocusBlockRepository {
  private readonly blocks = new Map<string, FocusBlock>();

  async save(block: FocusBlock): Promise<void> {
    this.blocks.set(block.id, block);
  }

  async findById(id: string): Promise<FocusBlock | null> {
    return this.blocks.get(id) ?? null;
  }

  async listByChild(childId: string, from: CalendarDate, to: CalendarDate): Promise<FocusBlock[]> {
    return [...this.blocks.values()].filter((block) => {
      const date = toSaoPauloDate(block.startedAt);
      return block.childId === childId && date >= from && date <= to;
    });
  }
}
