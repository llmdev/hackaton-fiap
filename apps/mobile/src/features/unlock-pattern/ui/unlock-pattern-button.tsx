import { useState } from 'react';
import { Button } from '@rotininha/ui-mobile';
import { api } from '../../../shared/api/index.ts';

/** O Responsável tira na hora a pausa do login por padrão (ADR-0017, regra 6). */
export function UnlockPatternButton({ childId, onUnlocked }: { childId: string; onUnlocked: () => void }) {
  const [busy, setBusy] = useState(false);

  async function unlock() {
    setBusy(true);
    try {
      await api.unlockChildPattern(childId);
      onUnlocked();
    } catch {
      // Sem conexão: a lista continua mostrando a pausa, e o Responsável pode tocar de novo.
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="secondary" size="sm" disabled={busy} onPress={unlock}>
      Destravar agora
    </Button>
  );
}
