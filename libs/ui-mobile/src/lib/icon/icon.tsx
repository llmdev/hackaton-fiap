import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { iconPaths, type IconName } from '@rotininha/design-tokens';
import { useTheme } from '../theme/theme-provider.tsx';

export type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export interface IconProps {
  name: IconName;
  /** Tokens `icon-sm` (20) a `icon-xl` (72). */
  size?: IconSize;
  /** Cor do traço; padrão é a cor do texto do tema (`ink`). */
  color?: string;
  /** Texto para leitores de tela. Sem ele o ícone é decorativo e some da árvore de acessibilidade. */
  label?: string;
}

/** Ícone do design system Rotininha: os mesmos desenhos do web (grade de 24 px, traço de 2 px). */
export function Icon({ name, size = 'md', color, label }: IconProps) {
  const theme = useTheme();
  const side = theme.size[`icon-${size}`];
  const xml = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
  return (
    <View
      accessible={label !== undefined}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!label}
      style={{ width: side, height: side }}
    >
      <SvgXml xml={xml} width={side} height={side} color={color ?? theme.colors.ink} />
    </View>
  );
}
