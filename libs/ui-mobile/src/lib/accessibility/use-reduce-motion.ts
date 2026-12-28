import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useAccessibilityPreferences } from './accessibility-preferences.tsx';

/**
 * `true` quando o aparelho pede menos movimento ou a criança tem "Movimento reduzido" ligado
 * (ADR-0033); componentes com animação devem pulá-la (RNF03).
 */
export function useReduceMotion(): boolean {
  const { reducedMotion: preferred } = useAccessibilityPreferences();
  const [system, setSystem] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setSystem(enabled);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return preferred || system;
}
