// Um import por peso: a raiz dos pacotes @expo-google-fonts traria todos os pesos para o bundle.
import { Lexend_400Regular } from '@expo-google-fonts/lexend/400Regular';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { Nunito_500Medium } from '@expo-google-fonts/nunito/500Medium';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import type { nativeFontFamilies } from '@rotininha/design-tokens';

type FamilyName = {
  [Role in keyof typeof nativeFontFamilies]: (typeof nativeFontFamilies)[Role][keyof (typeof nativeFontFamilies)[Role]];
}[keyof typeof nativeFontFamilies];

/**
 * Fontes do design system registradas com os nomes de `nativeFontFamilies`.
 * O tipo garante que toda família usada pelos tokens está aqui.
 */
export const fontSources: Record<FamilyName, number> = {
  Poppins_500Medium: require('@rotininha/design-tokens/fonts/Poppins-Medium.ttf'),
  Poppins_700Bold: require('@rotininha/design-tokens/fonts/Poppins-Bold.ttf'),
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Lexend_400Regular,
  Lexend_600SemiBold,
  Lexend_700Bold,
};
