import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultPreferences } from '@rotininha/contracts';
import { PreferencesProvider, usePreferences } from './preferences-provider.tsx';

const store = vi.hoisted(() => new Map<string, string>());
const access = vi.hoisted(() => ({ me: null as unknown }));
const api = vi.hoisted(() => ({ myPreferences: vi.fn(), updateMyPreferences: vi.fn() }));

vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => store.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void store.set(key, value),
}));
vi.mock('../../../shared/session/index.ts', () => ({ useAccess: () => access }));
vi.mock('../../../shared/api/index.ts', () => ({ api }));

const lia = { user: { id: 'lia', name: 'Lia', email: null }, family: { id: 'silva', name: 'Família Silva', role: 'crianca' } };
const saved = { ...defaultPreferences, fontSize: 3, palette: 'mar', colorMode: 'dark' } as const;

function Probe() {
  const { preferences } = usePreferences();
  return <Text>{`${preferences.palette} ${preferences.colorMode} fonte ${preferences.fontSize}`}</Text>;
}

const renderApp = () =>
  render(
    <PreferencesProvider>
      <Probe />
    </PreferencesProvider>,
  );

describe('PreferencesProvider', () => {
  beforeEach(() => {
    store.clear();
    access.me = lia;
    api.myPreferences.mockReset();
    api.updateMyPreferences.mockReset();
  });

  it('CA-002-11: num aparelho novo, sem nada guardado, aplica as preferências do servidor e guarda para a próxima', async () => {
    api.myPreferences.mockResolvedValue({ childId: 'lia', preferences: saved });
    await renderApp();

    await waitFor(() => expect(screen.getByText('mar dark fonte 3')).toBeTruthy());
    expect(JSON.parse(store.get('rotininha.prefs.lia') ?? 'null')).toEqual(saved);
  });

  it('CA-002-11: sem rede, vale o que ficou guardado da última entrada', async () => {
    store.set('rotininha.prefs.lia', JSON.stringify(saved));
    api.myPreferences.mockRejectedValue(new Error('offline'));
    await renderApp();

    await waitFor(() => expect(screen.getByText('mar dark fonte 3')).toBeTruthy());
  });

  it('sem Criança na sessão, valem as do padrão e a API não é chamada', async () => {
    access.me = null;
    await renderApp();

    expect(screen.getByText('sol light fonte 1')).toBeTruthy();
    expect(api.myPreferences).not.toHaveBeenCalled();
  });

  it('a troca da Criança aplica o que o servidor salvou', async () => {
    api.myPreferences.mockResolvedValue({ childId: 'lia', preferences: defaultPreferences });
    api.updateMyPreferences.mockResolvedValue({ childId: 'lia', preferences: { ...defaultPreferences, palette: 'bosque' } });
    let update: ReturnType<typeof usePreferences>['update'] = async () => undefined;
    function Grab() {
      update = usePreferences().update;
      return null;
    }
    await render(
      <PreferencesProvider>
        <Grab />
        <Probe />
      </PreferencesProvider>,
    );

    await act(() => update({ palette: 'bosque' }));

    expect(api.updateMyPreferences).toHaveBeenCalledWith({ palette: 'bosque' });
    expect(screen.getByText('bosque light fonte 1')).toBeTruthy();
  });
});
