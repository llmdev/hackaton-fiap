import { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import type { NativeTheme } from '@rotininha/design-tokens';
import { strokeWidth } from '../theme/metrics.ts';
import { useTheme, useThemedStyles } from '../theme/theme-provider.tsx';

export interface TextFieldProps
  extends Pick<TextInputProps, 'value' | 'onChangeText' | 'secureTextEntry' | 'keyboardType' | 'autoComplete' | 'textContentType' | 'autoCapitalize' | 'returnKeyType' | 'onSubmitEditing'> {
  label: string;
  /** Mensagem de erro do campo: diz o que fazer, sem culpar a pessoa. */
  error?: string | null;
  disabled?: boolean;
}

/** Campo de texto do design system (componente `TextField`): rótulo visível em cima e erro embaixo. */
export function TextField({ label, error, disabled = false, ...input }: TextFieldProps) {
  const styles = useThemedStyles(createStyles);
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();

  return (
    <View style={styles.field}>
      <Text nativeID={`${id}-label`} style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityLabelledBy={`${id}-label`}
        accessibilityState={{ disabled }}
        accessibilityHint={error ?? undefined}
        editable={!disabled}
        placeholderTextColor={theme.colors['ink-muted']}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, focused && styles.focused, error ? styles.invalid : null]}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function createStyles(t: NativeTheme) {
  return StyleSheet.create({
    field: { gap: t.spacing['space-2'], alignSelf: 'stretch' },
    label: { ...t.text.label, color: t.colors.ink },
    input: {
      ...t.text.body,
      minHeight: t.size['target-min'],
      paddingHorizontal: t.spacing['space-4'],
      borderRadius: t.radius['radius-md'],
      borderWidth: strokeWidth(t),
      borderColor: t.colors['line-strong'],
      backgroundColor: t.colors.surface,
      color: t.colors.ink,
    },
    focused: { borderColor: t.colors.primary },
    invalid: { borderColor: t.colors.danger },
    error: { ...t.text.caption, color: t.colors.danger },
  });
}
