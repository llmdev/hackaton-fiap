import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { Button, Notice, TextField, useThemedStyles } from '@rotininha/ui-mobile';
import { errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { validateSignIn, type SignInFieldErrors } from '../model/validate.ts';

/** Entrar com e-mail e senha (ADR-0017). Só entrar: criar conta e trocar senha ficam no web (CA-002-14). */
export function GuardianSignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { signInGuardian } = useAccess();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<SignInFieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit() {
    const checked = validateSignIn({ email, password });
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    setProblem(null);
    setSending(true);
    try {
      await signInGuardian(checked.email, checked.password);
      onSignedIn();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.form}>
      {problem ? <Notice tone="danger">{problem}</Notice> : null}
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        autoCapitalize="none"
      />
      <TextField
        label="Senha"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button onPress={submit} block disabled={sending}>
        {sending ? 'Entrando…' : 'Entrar'}
      </Button>
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({ form: { gap: t.spacing['space-4'] } });
}
