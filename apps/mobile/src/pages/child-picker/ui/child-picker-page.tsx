import type { DeviceChildDto } from '@rotininha/contracts';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Avatar, Button, Notice, useThemedStyles } from '@rotininha/ui-mobile';
import { api, errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { Screen } from '../../../shared/ui/index.ts';

/**
 * "Quem vai usar agora?" no aparelho vinculado (protótipo Main). Ao voltar para cá, a sessão do
 * Responsável sai: a área dele sempre pede o login de novo (ADR-0017, regra 8).
 */
export function ChildPickerPage() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { me, signOut } = useAccess();
  const [children, setChildren] = useState<DeviceChildDto[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (me?.family?.role === 'responsavel') signOut().catch(() => undefined);
      api
        .deviceChildren()
        .then((result) => setChildren(result.children))
        .catch((error: unknown) => setProblem(errorMessage(error)));
    }, [me, signOut]),
  );

  return (
    <Screen contentStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        Quem vai usar agora?
      </Text>
      {problem ? <Notice tone="attention">{problem}</Notice> : null}
      {children && children.length === 0 ? (
        <Notice tone="info" title="Nenhuma criança por aqui">
          Um responsável cadastra as crianças no site do Rotininha.
        </Notice>
      ) : null}
      <View style={styles.kids}>
        {(children ?? []).map((child) => (
          <Pressable
            key={child.id}
            accessibilityRole="button"
            accessibilityLabel={child.nickname}
            onPress={() => router.push({ pathname: '/entrar/[childId]', params: { childId: child.id } })}
            style={({ pressed }) => [styles.kid, pressed && styles.kidPressed]}
          >
            <Avatar name={child.nickname} tone={child.avatarTone} size={styles.kid.minWidth} />
            <Text style={styles.kidName}>{child.nickname}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.bottom}>
        <Button variant="quiet" size="sm" onPress={() => router.push('/responsavel/entrar')}>
          Sou responsável
        </Button>
      </View>
    </Screen>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    content: { alignItems: 'center' },
    title: { ...t.text['title-1'], color: t.colors.ink, textAlign: 'center' },
    kids: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.spacing['space-4'] },
    kid: {
      alignItems: 'center',
      gap: t.spacing['space-2'],
      minWidth: t.size['target-kid'] + t.spacing['space-5'],
      padding: t.spacing['space-3'],
      borderRadius: t.radius['radius-lg'],
    },
    kidPressed: { backgroundColor: t.colors['primary-soft'] },
    kidName: { ...t.text['body-lg'], color: t.colors.ink },
    bottom: { marginTop: 'auto' },
  });
}
