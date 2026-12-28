import type { HelpRequests } from '@rotininha/core';

/**
 * Pedidos de ajuda até o chat e o "Preciso de ajuda" (issue #25) existirem: ninguém pediu ajuda ainda,
 * então o bônus de autonomia sempre vale. A #25 troca este adaptador pelo repositório real.
 */
export const noHelpRequests: HelpRequests = {
  askedForHelp: async () => false,
};
