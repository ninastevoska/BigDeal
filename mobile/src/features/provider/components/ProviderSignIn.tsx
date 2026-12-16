import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/data/supabase/client';
import { AppInput } from '@/shared/components/AppInput';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  onOpenBuyer: () => void;
};

function getSignInErrorMessage(message: string): string {
  if (message.includes('Invalid login credentials')) {
    return 'Napačen e-poštni naslov ali geslo.';
  }
  if (message.includes('Email not confirmed')) {
    return 'E-poštni naslov še ni potrjen. Preveri svojo e-pošto.';
  }
  return 'Prijava ni uspela. Poskusi znova.';
}

// Začasna prijava za ponudnikov način, dokler ni na voljo skupni zaslon za prijavo.
// Po uspešni prijavi ProviderStartScreen sam znova naloži podatke.
export function ProviderSignIn({ onOpenBuyer }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    if (!email.trim() || !password) {
      setError('Vnesi e-poštni naslov in geslo.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(getSignInErrorMessage(signInError.message));
        setSubmitting(false);
      }
    } catch {
      setError('Povezava z zalednim sistemom ni uspela.');
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ponudnikov način</Text>
      <Text style={styles.description}>
        Za objavo ponudb in potrjevanje prevzemov se prijavi z računom, ki je član podjetja.
      </Text>

      <View style={styles.form}>
        <AppInput
          label="E-poštni naslov"
          value={email}
          onChangeText={setEmail}
          placeholder="ime@podjetje.si"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <AppInput
          label="Geslo"
          value={password}
          onChangeText={setPassword}
          placeholder="Geslo"
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={signIn}
          error={error || undefined}
        />

        <PrimaryButton title="Prijava" onPress={signIn} loading={submitting} fullWidth />
      </View>

      {__DEV__ ? (
        <View style={styles.devHint}>
          <Text style={styles.devHintText}>
            Lokalni demo: ponudnik@bigdeal.test ali zaposleni@bigdeal.test, geslo BigDeal123!
          </Text>
        </View>
      ) : null}

      <Pressable onPress={onOpenBuyer} style={styles.linkButton} accessibilityRole="link">
        <Text style={styles.link}>‹ Nazaj na odkrivanje ugodnosti</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  title: {
    ...typography.screenTitle,
    color: colors.text,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  form: {
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  devHint: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  devHintText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  linkButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  link: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
});