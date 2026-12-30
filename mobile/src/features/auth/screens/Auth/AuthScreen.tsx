import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ConfirmSignUpForm } from '@/features/auth/components/ConfirmSignUpForm';
import { PasswordResetForm } from '@/features/auth/components/PasswordResetForm';
import { SignInForm } from '@/features/auth/components/SignInForm';
import { SignUpForm } from '@/features/auth/components/SignUpForm';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Mode = 'signIn' | 'signUp' | 'confirm' | 'reset';

type Props = {
  description?: string;
  onResetFlowChange?: (active: boolean) => void;
};

// Prijava, registracija, potrditev računa in pozabljeno geslo na enem
// zaslonu. Ko uporabnik uspešno opravi prijavo, nadrejeni zaslon
// (zavihek Profil) namesto tega prikaže profil.
export default function AuthScreen({
  description = 'Prijavi se za rezervacije, shranjene ponudbe in urejanje profila.',
  onResetFlowChange,
}: Props) {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');

  function openSignIn() {
    onResetFlowChange?.(false);
    setMode('signIn');
  }

  function openConfirmation(nextEmail: string) {
    setEmail(nextEmail.trim());
    setMode('confirm');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {mode === 'signUp' ? 'Ustvari račun' : 'Dobrodošel v BigDeal'}
        </Text>
        <Text style={styles.description}>{description}</Text>

        {mode === 'signIn' || mode === 'signUp' ? (
          <View style={styles.tabs} accessibilityRole="tablist">
            {(['signIn', 'signUp'] as const).map((tab) => {
              const selected = mode === tab;

              return (
                <Pressable
                  key={tab}
                  onPress={() => setMode(tab)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  style={[styles.tab, selected && styles.tabSelected]}
                >
                  <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                    {tab === 'signIn' ? 'Prijava' : 'Registracija'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.card}>
          {mode === 'signIn' ? (
            <SignInForm
              initialEmail={email}
              onForgotPassword={(value) => {
                setEmail(value);
                setMode('reset');
              }}
              onNeedsConfirmation={openConfirmation}
            />
          ) : null}

          {mode === 'signUp' ? <SignUpForm onNeedsConfirmation={openConfirmation} /> : null}

          {mode === 'confirm' ? <ConfirmSignUpForm email={email} onBack={openSignIn} /> : null}

          {mode === 'reset' ? (
            <PasswordResetForm
              initialEmail={email}
              onBack={openSignIn}
              onBusyChange={(busy) => onResetFlowChange?.(busy)}
              onDone={() => onResetFlowChange?.(false)}
            />
          ) : null}
        </View>

        {__DEV__ && mode === 'signIn' ? (
          <View style={styles.devHint}>
            <Text style={styles.devHintText}>
              Lokalni demo: kupec@bigdeal.test, geslo BigDeal123!. Kode iz e-pošte so na
              http://127.0.0.1:54324 (Mailpit).
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  title: { ...typography.screenTitle, color: colors.text },
  description: { ...typography.bodySmall, color: colors.textSecondary },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.full,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelected: { backgroundColor: colors.surface },
  tabText: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
  tabTextSelected: { color: colors.primary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  devHint: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  devHintText: { ...typography.caption, color: colors.textSecondary },
});
