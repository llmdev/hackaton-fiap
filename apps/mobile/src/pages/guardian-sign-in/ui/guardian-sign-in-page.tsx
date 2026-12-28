import { useRouter } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, useThemedStyles } from '@rotininha/ui-mobile';
import { GuardianSignInForm } from '../../../features/sign-in-guardian/index.ts';
import { API_URL } from '../../../shared/config/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { Screen } from '../../../shared/ui/index.ts';

/**
 * Login do Responsável no app (protótipo RespLogin). No app só se entra: criar conta, aceitar Convite e
 * trocar a senha ficam no web, e a tela diz isso e leva até lá (spec 002, CA-002-14).
 */
export function GuardianSignInPage() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { deviceLinked } = useAccess();

  return (
    <Screen>
      {deviceLinked ? (
        <View style={styles.top}>
          <Button variant="quiet" size="sm" onPress={() => router.replace('/entrar')}>
            Voltar
          </Button>
        </View>
      ) : null}
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.title}>
          Área do responsável
        </Text>
        <Text style={styles.lead}>Entre com o seu e-mail e senha. As crianças não veem esta parte.</Text>
      </View>
      <GuardianSignInForm onSignedIn={() => router.replace('/responsavel')} />
      <View style={styles.web}>
        <Text style={styles.webText}>Esqueceu a senha ou ainda não tem conta? Faça isso pelo site do Rotininha no computador.</Text>
        <Button variant="quiet" size="sm" onPress={() => Linking.openURL(API_URL)} accessibilityLabel="Abrir o site do Rotininha">
          Abrir o site do Rotininha
        </Button>
      </View>
    </Screen>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    top: { flexDirection: 'row', justifyContent: 'flex-end' },
    intro: { gap: t.spacing['space-2'] },
    title: { ...t.text['title-1'], color: t.colors.ink },
    lead: { ...t.text.body, color: t.colors['ink-muted'] },
    web: { gap: t.spacing['space-2'], alignItems: 'flex-start' },
    webText: { ...t.text.caption, color: t.colors['ink-muted'] },
  });
}
