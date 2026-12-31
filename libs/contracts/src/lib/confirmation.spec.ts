import {
  completeOccurrenceResponseSchema,
  confirmationQueueResponseSchema,
  confirmManyResponseSchema,
  confirmManySchema,
  decisionResponseSchema,
  requestReviewSchema,
} from './confirmation.ts';

const occurrence = {
  id: 'task-1@2026-12-17',
  taskId: 'task-1',
  childId: 'ana',
  date: '2026-12-17',
  status: 'awaiting-confirmation',
  attempt: 1,
  seeds: 3,
  seedsCredited: false,
  reviewComment: null,
} as const;

describe('schemas de concluir e confirmar', () => {
  it('CA-001-04: a resposta do "Terminei" aceita Aguardando confirmação, e CA-001-05 aceita Concluída com sementes creditadas', () => {
    expect(completeOccurrenceResponseSchema.parse({ occurrence })).toEqual({ occurrence });
    const completed = { ...occurrence, status: 'completed', seedsCredited: true };
    expect(completeOccurrenceResponseSchema.parse({ occurrence: completed }).occurrence.status).toBe('completed');
    expect(completeOccurrenceResponseSchema.safeParse({ occurrence: { ...occurrence, status: 'done' } }).success).toBe(false);
  });

  it('CA-001-07: a decisão de pedir revisão devolve a Ocorrência Pendente com o comentário', () => {
    const reviewed = { ...occurrence, status: 'pending', reviewComment: 'Faltou guardar os livros' };
    expect(decisionResponseSchema.parse({ occurrence: reviewed }).occurrence.reviewComment).toBe('Faltou guardar os livros');
  });

  it('a fila traz cada Ocorrência com o apelido da criança, título, etapas e o instante da conclusão', () => {
    const item = {
      occurrenceId: occurrence.id,
      childId: 'ana',
      childNickname: 'Ana',
      taskId: 'task-1',
      date: '2026-12-17',
      title: 'Arrumar a mochila',
      icon: 'escola',
      steps: ['Tirar tudo', 'Guardar os livros'],
      skill: 'organization',
      seeds: 3,
      attempt: 1,
      submittedAt: '2026-12-17T15:00:00.000Z',
    };
    expect(confirmationQueueResponseSchema.parse({ items: [item] })).toEqual({ items: [item] });
    expect(confirmationQueueResponseSchema.safeParse({ items: [{ ...item, submittedAt: 'ontem' }] }).success).toBe(false);
  });

  it('o lote vai de 1 a 50 Ocorrências', () => {
    expect(confirmManySchema.parse({ occurrenceIds: ['a', 'b'] })).toEqual({ occurrenceIds: ['a', 'b'] });
    expect(confirmManySchema.safeParse({ occurrenceIds: [] }).error?.issues[0]?.message).toBe('Marque pelo menos uma tarefa para confirmar.');
    const tooMany = Array.from({ length: 51 }, (_, index) => `o-${index}`);
    expect(confirmManySchema.safeParse({ occurrenceIds: tooMany }).error?.issues[0]?.message).toBe('Confirme até 50 tarefas de uma vez.');
  });

  it('o resultado do lote diz, item a item, o que foi confirmado e o que foi recusado', () => {
    const results = [
      { occurrenceId: 'a', outcome: 'confirmed', occurrence: { ...occurrence, status: 'confirmed', seedsCredited: true } },
      { occurrenceId: 'b', outcome: 'rejected', code: 'occurrence.already-decided', message: 'Outro Responsável já decidiu sobre esta tarefa.' },
    ];
    expect(confirmManyResponseSchema.parse({ results })).toEqual({ results });
    expect(confirmManyResponseSchema.safeParse({ results: [{ occurrenceId: 'c', outcome: 'rejected' }] }).success).toBe(false);
  });

  it('pedir revisão exige um comentário de 1 a 500 caracteres, sem espaços nas pontas', () => {
    expect(requestReviewSchema.parse({ comment: '  Faltou o estojo ' })).toEqual({ comment: 'Faltou o estojo' });
    expect(requestReviewSchema.safeParse({ comment: '   ' }).error?.issues[0]?.message).toBe('Escreva o que faltou para a criança.');
    expect(requestReviewSchema.safeParse({ comment: 'a'.repeat(501) }).success).toBe(false);
  });
});
