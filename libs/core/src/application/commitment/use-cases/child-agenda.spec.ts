import type { Actor } from '../../../domain/access/entities/actor.ts';
import { guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { inMemoryCommitmentPorts } from '../../../adapters/in-memory/in-memory-commitment-ports.ts';
import type { CommitmentInput } from '../../../domain/commitment/entities/commitment.ts';
import { calendarDate, type CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { listChildCommitmentsUseCase, listUpcomingCommitmentsUseCase, MAX_AGENDA_DAYS } from './child-agenda.ts';
import { createCommitmentUseCase } from './manage-commitments.ts';

const d = (value: string): CalendarDate => calendarDate(value);
const wednesday = d('2026-12-30');
const kid = (id: string, familyId = 'f1'): Actor => ({ role: 'crianca', id, familyId });

const input = (title: string, overrides: Partial<CommitmentInput> = {}): CommitmentInput => ({
  type: 'exam',
  title,
  date: wednesday,
  period: 'morning',
  audience: { kind: 'family' },
  ...overrides,
});

async function setup(inputs: readonly CommitmentInput[]) {
  const deps = inMemoryCommitmentPorts();
  const maria = guardianActor('maria', 'f1');
  for (const commitment of inputs) await createCommitmentUseCase(deps, maria, commitment);
  return { deps, maria };
}

const titles = (entries: readonly { commitment: { title: string } }[]) => entries.map((entry) => entry.commitment.title);

describe('agenda da Criança', () => {
  it('CA-003-09: no "Meu dia" do Theo não aparece a Prova só da Ana', async () => {
    const { deps } = await setup([
      input('Prova da Ana', { audience: { kind: 'children', childIds: ['ana'] } }),
      input('Jantar em família', { type: 'event', period: 'evening' }),
    ]);
    const day = { from: wednesday, to: wednesday };

    expect(titles(await listChildCommitmentsUseCase(deps, kid('theo'), { childId: 'theo', ...day }))).toEqual(['Jantar em família']);
    expect(titles(await listChildCommitmentsUseCase(deps, kid('ana'), { childId: 'ana', ...day }))).toEqual([
      'Prova da Ana',
      'Jantar em família',
    ]);
  });

  it('CA-003-09: a Criança não consulta a agenda de outra Criança', async () => {
    const { deps } = await setup([]);
    await expect(
      listChildCommitmentsUseCase(deps, kid('theo'), { childId: 'ana', from: wednesday, to: wednesday }),
    ).rejects.toMatchObject({ code: 'access.other-child' });
    await expect(listUpcomingCommitmentsUseCase(deps, kid('theo'), 'ana')).rejects.toMatchObject({ code: 'access.other-child' });
  });

  it('CA-003-19: o Evento da Família toda aparece no painel de cada Criança', async () => {
    const { deps, maria } = await setup([input('Festa junina', { type: 'event' })]);
    for (const childId of ['ana', 'theo']) {
      const week = await listChildCommitmentsUseCase(deps, maria, { childId, from: d('2026-12-28'), to: d('2027-01-03') });
      expect(titles(week)).toEqual(['Festa junina']);
    }
  });

  it('CA-003-08: o Responsável de outra Família não vê a agenda das Crianças da f1', async () => {
    const { deps } = await setup([input('Prova')]);
    const caioDad = guardianActor('pai-caio', 'f2');
    await expect(
      listChildCommitmentsUseCase(deps, caioDad, { childId: 'ana', from: wednesday, to: wednesday }),
    ).rejects.toMatchObject({ code: 'child.not-in-family' });
    expect(await listChildCommitmentsUseCase(deps, caioDad, { childId: 'caio', from: wednesday, to: wednesday })).toEqual([]);
  });

  it(`recusa intervalo invertido ou com mais de ${MAX_AGENDA_DAYS} dias`, async () => {
    const { deps, maria } = await setup([]);
    const query = (from: string, to: string) => listChildCommitmentsUseCase(deps, maria, { childId: 'ana', from: d(from), to: d(to) });
    await expect(query('2026-12-30', '2026-12-29')).rejects.toMatchObject({ code: 'commitment.range-invalid' });
    await expect(query('2026-12-01', '2027-02-01')).rejects.toMatchObject({ code: 'commitment.range-invalid' });
    await expect(query('2026-12-01', '2027-01-31')).resolves.toEqual([]);
  });

  it('CA-003-14: o "Vem aí" de quarta mostra a Entrega de quinta e a Prova de sábado, sem a Prova de segunda nem o Evento', async () => {
    const { deps } = await setup([
      input('Prova de Ciências', { date: d('2027-01-02') }),
      input('Prova de segunda', { date: d('2027-01-04') }),
      input('Festa da escola', { type: 'event', date: d('2026-12-31') }),
      input('Entrega da maquete', { type: 'due', date: d('2026-12-31') }),
    ]);
    const upcoming = await listUpcomingCommitmentsUseCase(deps, kid('ana'), 'ana');
    expect(upcoming.map((entry) => [entry.date, entry.commitment.title])).toEqual([
      ['2026-12-31', 'Entrega da maquete'],
      ['2027-01-02', 'Prova de Ciências'],
    ]);
  });

  it('CA-003-14: sem Prova nem Entrega nos próximos 3 dias, o "Vem aí" vem vazio', async () => {
    const { deps } = await setup([input('Festa', { type: 'event', date: d('2026-12-31') })]);
    expect(await listUpcomingCommitmentsUseCase(deps, kid('ana'), 'ana')).toEqual([]);
  });
});
