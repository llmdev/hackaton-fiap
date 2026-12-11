import { DomainError } from './domain-error.ts';

describe('DomainError', () => {
  it('carrega um código estável e a mensagem', () => {
    const error = new DomainError('task.title-required', 'A tarefa precisa de um título.');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DomainError');
    expect(error.code).toBe('task.title-required');
    expect(error.message).toBe('A tarefa precisa de um título.');
  });
});
