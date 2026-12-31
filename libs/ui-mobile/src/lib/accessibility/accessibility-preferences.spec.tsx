import { Text } from 'react-native';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react-native';
import { AccessibilityPreferencesProvider, useSimpleMode, useSoundEnabled } from './accessibility-preferences.tsx';
import { useReduceMotion } from './use-reduce-motion.ts';

function Probe() {
  return <Text>{`simples=${String(useSimpleMode())} som=${String(useSoundEnabled())} movimento=${String(useReduceMotion())}`}</Text>;
}

describe('preferências de acessibilidade no app', () => {
  it('sem provider vale o padrão: modo normal, som ligado e movimento do sistema', async () => {
    await render(<Probe />);
    expect(screen.getByText('simples=false som=true movimento=false')).toBeTruthy();
  });

  it('a preferência da criança liga o modo simples, desliga o som e reduz o movimento mesmo com o sistema normal', async () => {
    await render(
      <AccessibilityPreferencesProvider simpleMode sound={false} reducedMotion>
        <Probe />
      </AccessibilityPreferencesProvider>,
    );
    expect(screen.getByText('simples=true som=false movimento=true')).toBeTruthy();
  });
});
