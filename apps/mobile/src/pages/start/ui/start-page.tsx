import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { useAccess } from '../../../shared/session/index.ts';

/**
 * Porta de entrada do app (ADR-0017): aparelho sem vínculo vai para o login do Responsável; com a sessão
 * de uma Criança, abre o "Meu dia"; nos outros casos, a escolha de quem vai entrar.
 */
export function StartPage() {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const { loading, deviceLinked, me } = useAccess();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator accessibilityLabel="Abrindo o Rotininha" color={theme.colors.primary} />
      </View>
    );
  }
  if (me?.family?.role === 'crianca') return <Redirect href="/meu-dia" />;
  if (!deviceLinked) return <Redirect href={me?.family ? '/responsavel' : '/responsavel/entrar'} />;
  return <Redirect href="/entrar" />;
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.bg } });
}
