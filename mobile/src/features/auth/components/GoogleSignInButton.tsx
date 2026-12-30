import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  disabled?: boolean;
  onError: (message: string) => void;
};

// Prikaže se samo, če je prijava z Googlom vklopljena v Supabase.
export function GoogleSignInButton({ disabled = false, onError }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    authRepository.isGoogleEnabled().then((value) => {
      if (active) setEnabled(value);
    });

    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;

  async function signIn() {
    if (busy || disabled) return;

    setBusy(true);

    try {
      await authRepository.signInWithGoogle();
    } catch (error) {
      onError(getAuthErrorMessage(error, 'Prijava z Google računom ni uspela. Poskusi znova.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>ali</Text>
        <View style={styles.line} />
      </View>

      <Pressable
        onPress={signIn}
        disabled={busy || disabled}
        accessibilityRole="button"
        accessibilityLabel="Nadaljuj z Google računom"
        accessibilityState={{ disabled: busy || disabled, busy }}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
          (busy || disabled) && styles.disabled,
        ]}
      >
        {busy ? (
          <ActivityIndicator color={colors.primary} size="small" />
        ) : (
          <>
            <Text style={styles.logo}>G</Text>
            <Text style={styles.text}>Nadaljuj z Google računom</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { ...typography.caption, color: colors.textSecondary },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pressed: { backgroundColor: colors.surfaceSecondary },
  disabled: { opacity: 0.5 },
  logo: { fontSize: 18, fontWeight: '700', color: '#4285F4' },
  text: { ...typography.button, color: colors.text },
});
