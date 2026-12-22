import type { FamilyHistoryEntry } from '@rotininha/core';

/** Uma linha do histórico, já em frase, com o horário e o dia em São Paulo. */
export interface HistoryEntryView {
  readonly id: string;
  readonly text: string;
  readonly day: string;
  readonly time: string;
  readonly dateTime: string;
}

/** Um dia do histórico, com as linhas da mais recente para a mais antiga. */
export interface HistoryDayView {
  readonly day: string;
  readonly entries: readonly HistoryEntryView[];
}

const dayFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

/**
 * Frase de cada ação, com o nome gravado no momento dela (continua legível depois que a pessoa sai,
 * CA-002-06). Quem está vendo aparece como "Você".
 */
export function describeHistoryEntry(entry: FamilyHistoryEntry, currentGuardianId: string): string {
  const isMe = entry.actor.id === currentGuardianId;
  const who = isMe ? 'Você' : entry.actor.name;
  const subject = entry.subject?.id === currentGuardianId ? 'você' : (entry.subject?.name ?? '');
  switch (entry.action) {
    case 'family.created':
      return `${who} criou a família`;
    case 'family.updated':
      return `${who} editou a família, que agora se chama ${subject}`;
    case 'invite.created':
      return `${who} gerou um convite`;
    case 'guardian.joined':
      return `${who} entrou na família pelo convite`;
    case 'guardian.removed':
      return entry.subject?.id === entry.actor.id ? `${who} saiu da família` : `${who} tirou ${subject} da família`;
  }
}

/** Agrupa por dia, do mais recente para o mais antigo (o core entrega do mais antigo para o mais recente). */
export function toHistoryDays(entries: readonly FamilyHistoryEntry[], currentGuardianId: string): HistoryDayView[] {
  const days: { day: string; entries: HistoryEntryView[] }[] = [];
  for (const entry of [...entries].reverse()) {
    const view: HistoryEntryView = {
      id: entry.id,
      text: describeHistoryEntry(entry, currentGuardianId),
      day: dayFormat.format(entry.occurredAt),
      time: timeFormat.format(entry.occurredAt),
      dateTime: entry.occurredAt.toISOString(),
    };
    const last = days.at(-1);
    if (last && last.day === view.day) last.entries.push(view);
    else days.push({ day: view.day, entries: [view] });
  }
  return days;
}
