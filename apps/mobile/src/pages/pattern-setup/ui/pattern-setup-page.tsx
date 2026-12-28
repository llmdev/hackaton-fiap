import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, useThemedStyles } from '@rotininha/ui-mobile';
import { PatternSetup } from '../../../features/set-pattern/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { Screen } from '../../../shared/ui/index.ts';

/** Cadastrar ou redefinir o desenho de uma Criança, dentro da área do Responsável. */
export function PatternSetupPage() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { loading, me } = useAccess();
  const { childId, nickname = '' } = useLocalSearchParams<{ childId: string; nickname?: string }>();

  if (loading) return null;
  if (me?.family?.role !== 'responsavel') return <Redirect href="/responsavel/entrar" />;

  return (
    <Screen>
      <View style={styles.top}>
        <Button variant="quiet" size="sm" onPress={() => router.back()}>
          Voltar para a lista
        </Button>
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {`Desenho de ${nickname}`}
      </Text>
      <PatternSetup childId={childId} nickname={nickname} onDone={() => router.back()} />
    </Screen>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    top: { flexDirection: 'row' },
    title: { ...t.text['title-2'], color: t.colors.ink },
  });
}
