import type { DeviceChildDto } from '@rotininha/contracts';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Avatar, Button, Notice, strokeWidth, useTheme, useThemedStyles } from '@rotininha/ui-mobile';
import { childAccessStatus } from '../../../entities/device-child/index.ts';
import { DevicePanel } from '../../../features/link-device/index.ts';
import { SignInWithoutPatternControl } from '../../../features/sign-in-without-pattern/index.ts';
import { UnlockPatternButton } from '../../../features/unlock-pattern/index.ts';
import { api, errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { Screen } from '../../../shared/ui/index.ts';

/**
 * Área do Responsável no app (protótipo RespAparelho): este celular e o desenho de cada Criança.
 * Sempre exige a sessão do próprio Responsável (ADR-0017, regra 8); sair volta para a escolha da Criança.
 */
export function GuardianAreaPage() {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const router = useRouter();
  const { loading, me, deviceLinked, signOut } = useAccess();
  const [children, setChildren] = useState<DeviceChildDto[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!deviceLinked) return setChildren([]);
    api
      .deviceChildren()
      .then((result) => setChildren(result.children))
      .catch((error: unknown) => setProblem(errorMessage(error)));
  }, [deviceLinked]);

  useFocusEffect(load);

  if (loading) return null;
  if (me?.family?.role !== 'responsavel') return <Redirect href="/responsavel/entrar" />;
  const familyName = me.family.name;

  async function leave() {
    await signOut();
    router.replace(deviceLinked ? '/entrar' : '/responsavel/entrar');
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Aparelho
        </Text>
        <Text style={styles.lead}>Este celular e o desenho de cada criança</Text>
      </View>
      <DevicePanel familyName={familyName} />
      {problem ? <Notice tone="attention">{problem}</Notice> : null}
      {deviceLinked ? (
        <View style={styles.panel}>
          <Text accessibilityRole="header" style={styles.panelTitle}>
            Desenho de cada criança
          </Text>
          {children.length === 0 ? <Text style={styles.lead}>Cadastre as crianças no site do Rotininha.</Text> : null}
          {children.map((child) => (
            <View key={child.id} style={styles.child}>
              <View style={styles.row}>
                <Avatar name={child.nickname} tone={child.avatarTone} size={theme.size['icon-lg']} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{child.nickname}</Text>
                  <Text style={styles.status}>{childAccessStatus(child)}</Text>
                </View>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push({ pathname: '/responsavel/padrao/[childId]', params: { childId: child.id, nickname: child.nickname } })}
                >
                  {child.hasPattern ? 'Redefinir' : 'Criar desenho'}
                </Button>
              </View>
              {child.lockedUntil ? <UnlockPatternButton childId={child.id} onUnlocked={load} /> : null}
              <SignInWithoutPatternControl
                childId={child.id}
                nickname={child.nickname}
                enabled={child.signInWithoutPattern}
                onChanged={load}
                onSignedIn={() => router.replace('/meu-dia')}
              />
            </View>
          ))}
          <Text style={styles.hint}>Faça o desenho junto com a criança. Ela só precisa lembrar do caminho.</Text>
        </View>
      ) : null}
      <Button variant="quiet" onPress={leave}>
        {deviceLinked ? 'Sair e passar o celular para a criança' : 'Sair'}
      </Button>
    </Screen>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    header: { gap: t.spacing['space-1'] },
    title: { ...t.text['title-1'], color: t.colors.ink },
    lead: { ...t.text.body, color: t.colors['ink-muted'] },
    panel: {
      gap: t.spacing['space-4'],
      padding: t.spacing['space-4'],
      borderRadius: t.radius['radius-lg'],
      backgroundColor: t.colors.surface,
      borderWidth: strokeWidth(t),
      borderColor: t.colors.line,
    },
    panelTitle: { ...t.text['title-3'], color: t.colors.ink },
    child: { gap: t.spacing['space-2'] },
    row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing['space-3'] },
    rowText: { flex: 1 },
    name: { ...t.text.label, color: t.colors.ink },
    status: { ...t.text.caption, color: t.colors['ink-muted'] },
    hint: { ...t.text.caption, color: t.colors['ink-muted'] },
  });
}
