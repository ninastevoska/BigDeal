import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorCode, getAuthErrorMessage } from '@/features/auth/authErrors';
import { validateEmail } from '@/features/auth/authValidation';
import { GoogleSignInButton } from '@/features/auth/components/GoogleSignInButton';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { authStyles } from './authStyles';

type Props = {
  initialEmail?: string;
  notice?: string;
  onForgotPassword: (email: string) => void;
  onNeedsConfirmation: (email: string) => void;
};

export function SignInForm({
  initialEmail = '',
  notice,
  onForgotPassword,
  onNeedsConfirmation,
}: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;

    const nextErrors = {
      email: validateEmail(email) ?? undefined,
      password: password ? undefined : 'Vnesi geslo.',
    };

    setErrors(nextErrors);
    setFormError('');

    if (nextErrors.email || nextErrors.password) return;

    setSubmitting(true);

    try {
      await authRepository.signIn(email, password);
      setPassword('');
    } catch (error) {
      if (getAuthErrorCode(error) === 'email_not_confirmed') {
        onNeedsConfirmation(email);
        return;
      }

      setFormError(getAuthErrorMessage(error, 'Prijava ni uspela. Poskusi znova.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={authStyles.form}>
      {notice ? <FormMessage type="success" message={notice} /> : null}

      <AppInput
        label="E-poštni naslov"
        value={email}
        onChangeText={setEmail}
        placeholder="ime@primer.si"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={errors.email}
      />

      <AppInput
        label="Geslo"
        value={password}
        onChangeText={setPassword}
        placeholder="Geslo"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
        error={errors.password}
      />

      <Pressable
        onPress={() => onForgotPassword(email)}
        accessibilityRole="button"
        style={styles.forgot}
      >
        <Text style={authStyles.link}>Pozabljeno geslo?</Text>
      </Pressable>

      {formError ? <FormMessage type="error" message={formError} /> : null}

      <PrimaryButton title="Prijava" onPress={submit} loading={submitting} fullWidth />

      <GoogleSignInButton disabled={submitting} onError={setFormError} />
    </View>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', paddingVertical: 4 },
});
