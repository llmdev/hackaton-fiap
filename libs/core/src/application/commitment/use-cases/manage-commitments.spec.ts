import { childActor, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { inMemoryCommitmentPorts } from '../../../adapters/in-memory/in-memory-commitment-ports.ts';
import type { CommitmentInput } from '../../../domain/commitment/entities/commitment.ts';
import { calendarDate, type CalendarDate } from '../../../domain/shared/calendar-date.ts';
import { listChildCommitmentsUseCase } from './child-agenda.ts';
import {
  createCommitmentUseCase,
  deleteCommitmentUseCase,
  editCommitmentUseCase,
  findCommitmentUseCase,
  listFamilyCommitmentsUseCase,
  removeChildFromCommitmentsUseCase,
} from './manage-commitments.ts';

const d = (value: string): CalendarDate => calendarDate(value);
const friday = d('2027-01-08');

const examForAna = (overrides: Partial<CommitmentInput> = {}): CommitmentInput => ({
  type: 'exam',
  title: 'Prova de Matemática',
  date: friday,
  period: 'afternoon',
  time: { start: '14:00', end: null },
  audience: { kind: 'children', childIds: ['ana'] },
  ...overrides,
});

function setup() {
  const childrenByFamily: Record<string, string[]> = { f1: ['ana', 'theo'], f2: ['caio'] };
  const deps = inMemoryCommitmentPorts(undefined, childrenByFamily);
  const maria = guardianActor('maria', 'f1');
  const agendaOf = async (childId: string, from = friday, to = friday) =>
    (await listChildCommitmentsUseCase(deps, maria, { childId, from, to })).map((entry) => [entry.date, entry.commitment.title]);
  return { deps, childrenByFamily, maria, caioDad: guardianActor('pai-caio', 'f2'), agendaOf };
}

describe('gestão de Compromissos pelo Responsável', () => {
  it('CA-003-01: a Prova da Ana é gravada na Família e aparece só para a Ana naquela data', async () => {
    const { deps, maria, agendaOf } = setup();
    const exam = await createCommitmentUseCase(deps, maria, examForAna());

    expect(exam).toMatchObject({ id: 'id-1', familyId: 'f1' });
    expect(await findCommitmentUseCase(deps, maria, exam.id)).toEqual(exam);
    expect(await agendaOf('ana')).toEqual([[friday, 'Prova de Matemática']]);
    expect(await agendaOf('theo')).toEqual([]);
  });

  it('CA-003-02: Compromisso inválido é recusado com code estável e nada é gravado', async () => {
    const { deps, maria } = setup();
    await expect(createCommitmentUseCase(deps, maria, examForAna({ title: ' ' }))).rejects.toMatchObject({
      code: 'commitment.title-required',
    });
    await expect(
      createCommitmentUseCase(deps, maria, examForAna({ time: { start: '14:00', end: '13:00' } })),
    ).rejects.toMatchObject({ code: 'commitment.time-invalid' });
    expect(await listFamilyCommitmentsUseCase(deps, maria)).toEqual([]);
  });

  it('CA-003-03: um Evento da Família toda aparece também para a Criança cadastrada depois', async () => {
    const { deps, childrenByFamily, maria, agendaOf } = setup();
    await createCommitmentUseCase(deps, maria, examForAna({ type: 'event', title: 'Reunião de pais', audience: { kind: 'family' } }));
    childrenByFamily['f1']?.push('lia');

    for (const child of ['ana', 'theo', 'lia']) {
      expect(await agendaOf(child)).toEqual([[friday, 'Reunião de pais']]);
    }
  });

  it('CA-003-05: editar a Prova da Ana para o Theo tira da agenda dela e põe na dele, em todas as datas', async () => {
    const { deps, maria, agendaOf } = setup();
    const weekly = await createCommitmentUseCase(
      deps,
      maria,
      examForAna({ date: d('2026-12-01'), repeat: { kind: 'weekly', weekdays: [5], until: null } }),
    );

    await editCommitmentUseCase(deps, maria, weekly.id, { audience: { kind: 'children', childIds: ['theo'] } });

    const past = d('2026-12-04');
    expect(await agendaOf('ana', past, friday)).toEqual([]);
    expect((await agendaOf('theo', past, friday)).map(([date]) => date)).toEqual([
      '2026-12-04',
      '2026-12-11',
      '2026-12-18',
      '2026-12-25',
      '2027-01-01',
      '2027-01-08',
    ]);
  });

  it('CA-003-06: excluir um semanal o tira de todas as datas, passadas e futuras', async () => {
    const { deps, maria, agendaOf } = setup();
    const weekly = await createCommitmentUseCase(
      deps,
      maria,
      examForAna({ date: d('2026-12-01'), repeat: { kind: 'weekly', weekdays: [5], until: null } }),
    );

    await deleteCommitmentUseCase(deps, maria, weekly.id);

    expect(await agendaOf('ana', d('2026-12-01'), d('2027-01-31'))).toEqual([]);
    await expect(findCommitmentUseCase(deps, maria, weekly.id)).rejects.toMatchObject({ code: 'commitment.not-found' });
  });

  it('CA-003-07: a Criança não cria, não edita e não exclui Compromisso, e nada é gravado', async () => {
    const { deps, maria } = setup();
    const exam = await createCommitmentUseCase(deps, maria, examForAna());
    const kid = childActor('f1');

    await expect(createCommitmentUseCase(deps, kid, examForAna())).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(editCommitmentUseCase(deps, kid, exam.id, { title: 'Outra' })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
    await expect(deleteCommitmentUseCase(deps, kid, exam.id)).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    await expect(listFamilyCommitmentsUseCase(deps, kid)).rejects.toMatchObject({ code: 'access.child-not-allowed' });
    expect(await listFamilyCommitmentsUseCase(deps, maria)).toEqual([exam]);
  });

  it('CA-003-08: Responsável de outra Família não lê, não edita, não exclui e não escolhe Criança de fora', async () => {
    const { deps, maria, caioDad } = setup();
    const exam = await createCommitmentUseCase(deps, maria, examForAna());

    await expect(findCommitmentUseCase(deps, caioDad, exam.id)).rejects.toMatchObject({ code: 'commitment.not-found' });
    await expect(editCommitmentUseCase(deps, caioDad, exam.id, { title: 'Outra' })).rejects.toMatchObject({
      code: 'commitment.not-found',
    });
    await expect(deleteCommitmentUseCase(deps, caioDad, exam.id)).rejects.toMatchObject({ code: 'commitment.not-found' });
    await expect(createCommitmentUseCase(deps, maria, examForAna({ audience: { kind: 'children', childIds: ['caio'] } }))).rejects.toMatchObject({
      code: 'commitment.child-not-in-family',
    });
    await expect(
      editCommitmentUseCase(deps, maria, exam.id, { audience: { kind: 'children', childIds: ['ana', 'caio'] } }),
    ).rejects.toMatchObject({ code: 'commitment.child-not-in-family' });

    expect(await listFamilyCommitmentsUseCase(deps, caioDad)).toEqual([]);
    expect(await listFamilyCommitmentsUseCase(deps, maria)).toEqual([exam]);
  });

  it('lista os Compromissos da Família pela data', async () => {
    const { deps, maria } = setup();
    await createCommitmentUseCase(deps, maria, examForAna({ title: 'Depois' }));
    await createCommitmentUseCase(deps, maria, examForAna({ title: 'Antes', date: d('2027-01-04') }));
    expect((await listFamilyCommitmentsUseCase(deps, maria)).map((c) => c.title)).toEqual(['Antes', 'Depois']);
  });

  it('CA-003-10: excluir a Ana apaga o Compromisso só dela, deixa o compartilhado só com o Theo e mantém o da Família toda', async () => {
    const { deps, childrenByFamily, maria, agendaOf } = setup();
    const onlyAna = await createCommitmentUseCase(deps, maria, examForAna({ title: 'Só da Ana' }));
    const shared = await createCommitmentUseCase(
      deps,
      maria,
      examForAna({ title: 'Ana e Theo', audience: { kind: 'children', childIds: ['ana', 'theo'] } }),
    );
    const family = await createCommitmentUseCase(deps, maria, examForAna({ title: 'Família toda', audience: { kind: 'family' } }));

    const result = await removeChildFromCommitmentsUseCase(deps, maria, 'ana');
    childrenByFamily['f1'] = ['theo'];

    expect(result).toEqual({ updated: [shared.id], deleted: [onlyAna.id] });
    expect(await listFamilyCommitmentsUseCase(deps, maria)).toEqual([
      expect.objectContaining({ id: shared.id, audience: { kind: 'children', childIds: ['theo'] } }),
      family,
    ]);
    expect(await agendaOf('theo')).toEqual([
      [friday, 'Ana e Theo'],
      [friday, 'Família toda'],
    ]);
    const all = await listFamilyCommitmentsUseCase(deps, maria);
    expect(all.some((c) => c.audience.kind === 'children' && c.audience.childIds.includes('ana'))).toBe(false);
  });

  it('CA-003-10: só um Responsável da Família tira a Criança dos Compromissos', async () => {
    const { deps } = setup();
    await expect(removeChildFromCommitmentsUseCase(deps, childActor('f1'), 'ana')).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
  });
});
