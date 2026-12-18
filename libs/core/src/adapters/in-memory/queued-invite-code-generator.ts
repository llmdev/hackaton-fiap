import type { InviteCodeGenerator } from '../../application/family/ports/invite-code-generator.ts';

/** Devolve os códigos na ordem dada. */
export class QueuedInviteCodeGenerator implements InviteCodeGenerator {
  constructor(private readonly codes: string[]) {}

  generate(): string {
    const code = this.codes.shift();
    if (code === undefined) throw new Error('Sem códigos de convite na fila do teste.');
    return code;
  }
}
