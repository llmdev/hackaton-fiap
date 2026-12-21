import type { HelpRequests } from '../../application/progress/ports/help-requests.ts';

/** Pedidos de ajuda marcados pelo teste, por Ocorrência. */
export class InMemoryHelpRequests implements HelpRequests {
  private readonly occurrenceIds = new Set<string>();

  ask(occurrenceId: string): void {
    this.occurrenceIds.add(occurrenceId);
  }

  async askedForHelp(occurrenceId: string): Promise<boolean> {
    return this.occurrenceIds.has(occurrenceId);
  }
}
