import { errorCode, fieldErrorsFromIssues, readFields } from './form-state.ts';

describe('form-state', () => {
  it('lê os campos de texto do formulário', () => {
    const data = new FormData();
    data.set('email', 'ana@exemplo.com');
    expect(readFields(data, ['email', 'password'])).toEqual({ email: 'ana@exemplo.com', password: '' });
  });

  it('guarda só o primeiro erro de cada campo', () => {
    const errors = fieldErrorsFromIssues([
      { path: ['email'], message: 'primeiro' },
      { path: ['email'], message: 'segundo' },
      { path: ['name'], message: 'nome' },
    ]);
    expect(errors).toEqual({ email: 'primeiro', name: 'nome' });
  });

  it('reconhece erros com código estável', () => {
    const error = Object.assign(new Error('Convite não encontrado.'), { code: 'invite.not-found' });
    expect(errorCode(error)).toEqual({ code: 'invite.not-found', message: 'Convite não encontrado.' });
    expect(errorCode(new Error('falha'))).toBeNull();
  });
});
