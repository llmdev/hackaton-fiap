import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@rotininha/ui-mobile';
import { GuardianSignInPage } from './guardian-sign-in-page.tsx';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const access = vi.hoisted(() => ({ deviceLinked: false, signInGuardian: vi.fn() }));

vi.mock('expo-router', () => ({ useRouter: () => router }));
vi.mock('../../../shared/session/index.ts', () => ({ useAccess: () => access }));
vi.mock('../../../shared/api/index.ts', () => ({
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : 'erro'),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function renderPage() {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <GuardianSignInPage />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('login do Responsável no app', () => {
  beforeEach(() => {
    router.replace.mockClear();
    access.signInGuardian.mockReset();
    access.deviceLinked = false;
  });

  it('CA-002-14: sem cadastro nem recuperação de senha; aponta para o web', async () => {
    const openURL = vi.spyOn(Linking, 'openURL').mockResolvedValue(true);
    await renderPage();

    expect(screen.getByRole('header', { name: 'Área do responsável' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy();
    // Nada de criar conta, aceitar Convite ou trocar senha no app.
    expect(screen.queryByRole('button', { name: /criar conta|cadastr|esqueci|recuperar|trocar a senha|convite/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /criar conta|cadastr|esqueci|recuperar|convite/i })).toBeNull();
    expect(screen.getByText('Esqueceu a senha ou ainda não tem conta? Faça isso pelo site do Rotininha no computador.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir o site do Rotininha' }));
    expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^https?:\/\//));
  });

  it('entra e vai para a área do responsável', async () => {
    access.signInGuardian.mockResolvedValue(undefined);
    await renderPage();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'Ana@Exemplo.com');
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'rotininha123');
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(access.signInGuardian).toHaveBeenCalledWith('ana@exemplo.com', 'rotininha123');
    expect(router.replace).toHaveBeenCalledWith('/responsavel');
  });

  it('campos vazios mostram o que falta, sem chamar o servidor', async () => {
    await renderPage();
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Digite a sua senha.')).toBeTruthy();
    expect(access.signInGuardian).not.toHaveBeenCalled();
  });

  it('senha errada aparece como aviso', async () => {
    access.signInGuardian.mockRejectedValue(new Error('E-mail ou senha não conferem. Confira e tente de novo.'));
    await renderPage();
    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'errada');
    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail ou senha não conferem. Confira e tente de novo.')).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
