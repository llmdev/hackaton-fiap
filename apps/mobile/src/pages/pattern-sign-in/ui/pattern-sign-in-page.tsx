import type { DeviceChildDto } from '@rotininha/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Avatar, Button, Notice, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { PatternSignIn } from '../../../features/sign-in-pattern/index.ts';
import { api, errorMessage } from '../../../shared/api/index.ts';
import { Screen } from '../../../shared/ui/index.ts';

/** A Criança escolhida desenha o caminho dela (protótipo Main). Sem desenho cadastrado, chama um responsável. */
export function PatternSignInPage() {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const router = useRouter();
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const [child, setChild] = useState<DeviceChildDto | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    api
      .deviceChildren()
      .then((result) => {
        const found = result.children.find((item) => item.id === childId);
        if (found) setChild(found);
        else setProblem('Não achamos essa criança neste celular. Escolha de novo.');
      })
      .catch((error: unknown) => setProblem(errorMessage(error)));
  }, [childId]);

  return (
    <Screen contentStyle={styles.content}>
      {child ? (
        <>
          <View style={styles.who}>
            <Avatar name={child.nickname} tone={child.avatarTone} size={theme.size['icon-xl']} />
            <Text accessibilityRole="header" style={styles.name}>
              {child.nickname}
            </Text>
          </View>
          {child.hasPattern ? (
            <PatternSignIn childId={child.id} nickname={child.nickname} lockedUntil={child.lockedUntil} onSignedIn={() => router.replace('/meu-dia')} />
          ) : (
            <Notice tone="info" title="Ainda não há desenho para você">
              Chame um responsável para criar o seu caminho.
            </Notice>
          )}
        </>
      ) : null}
      {problem ? <Notice tone="attention">{problem}</Notice> : null}
      <View style={styles.bottom}>
        <Button variant="quiet" size="sm" onPress={() => router.replace('/entrar')}>
          Trocar de criança
        </Button>
      </View>
    </Screen>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    content: { alignItems: 'center' },
    who: { alignItems: 'center', gap: t.spacing['space-2'] },
    name: { ...t.text['title-2'], color: t.colors.ink },
    bottom: { marginTop: 'auto' },
  });
}
