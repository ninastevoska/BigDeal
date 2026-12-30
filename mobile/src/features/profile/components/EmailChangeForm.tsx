import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import { OTP_LENGTH, validateEmail, validateOtp } from '@/features/auth/authValidation';
import { authStyles } from '@/features/auth/components/authStyles';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { ProfileSection } from './ProfileSection';

type Props = {
  currentEmail: string;
  // Uporabniki z geslom pred spremembo potrdijo trenutno geslo.
  requiresPassword: boolean;
  // Naslov, ki že čaka na potrditev (user.new_email).
  pendingEmail?: string | null;
};

type Fields = 'newEmail' | 'password' | 'code';

export function EmailChangeForm({ currentEmail, requiresPassword, pendingEmail }: Props) {
  const [step, setStep] = useState<'request' | 'verify'>(pendingEmail ? 'verify' : 'request');
  const [values, setValues] = useState<Record<Fields, string>>({
    newEmail: pendingEmail ?? '',
    password: '',
    code: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(
    pendingEmail
      ? { type: 'success', text: `Sprememba na ${pendingEmail} čaka na potrditev s kodo iz e-pošte.` }
      : null
  );
  const [submitting, setSubmitting] = useState(false);

  function update(field: Fields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function requestChange() {
    if (submitting) return;

    const nextErrors: Partial<Record<Fields, string>> = {
      newEmail: validateEmail(values.newEmail) ?? undefined,
      password: requiresPassword && !values.password ? 'Vnesi trenutno geslo.' : undefined,
    };

    setErrors(nextErrors);
    setMessage(null);

    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);

    try {
      await authRepository.requestEmailChange({
        currentEmail,
        newEmail: values.newEmail,
        currentPassword: requiresPassword ? values.password : undefined,
      });

      setValues((current) => ({ ...current, password: '', code: '' }));
      setStep('verify');
      setMessage({
        type: 'success',
        text: `Na ${values.newEmail.trim()} smo poslali ${OTP_LENGTH}-mestno kodo.`,
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: getAuthErrorMessage(error, 'E-poštnega naslova ni bilo mogoče spremeniti.'),
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function verify() {
    if (submitting) return;

    const codeError = validateOtp(values.code);

    setErrors({ code: codeError ?? undefined });
    setMessage(null);

    if (codeError) return;

    setSubmitting(true);

    try {
      await authRepository.verifyEmailChange(values.newEmail, values.code);

      setStep('request');
      setValues({ newEmail: '', password: '', code: '' });
      setMessage({ type: 'success', text: 'E-poštni naslov je spremenjen.' });
    } catch (error) {
      setMessage({ type: 'error', text: getAuthErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  function cancel() {
    setStep('request');
    setValues({ newEmail: '', password: '', code: '' });
    setErrors({});
    setMessage(null);
  }

  return (
    <ProfileSection title="E-poštni naslov" description={`Trenutni naslov: ${currentEmail}`}>
      <View style={authStyles.form}>
        {step === 'request' ? (
          <>
            <AppInput
              label="Nov e-poštni naslov"
              value={values.newEmail}
              onChangeText={(value) => update('newEmail', value)}
              placeholder="nov@primer.si"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              error={errors.newEmail}
            />

            {requiresPassword ? (
              <AppInput
                label="Trenutno geslo"
                accessibilityLabel="Trenutno geslo za spremembo e-pošte"
                value={values.password}
                onChangeText={(value) => update('password', value)}
                secureTextEntry
                autoComplete="current-password"
                textContentType="password"
                error={errors.password}
              />
            ) : null}

            {message ? <FormMessage type={message.type} message={message.text} /> : null}

            <PrimaryButton
              title="Pošlji kodo na nov naslov"
              onPress={requestChange}
              loading={submitting}
              fullWidth
            />
          </>
        ) : (
          <>
            {message ? <FormMessage type={message.type} message={message.text} /> : null}

            <AppInput
              label="Koda za nov naslov"
              value={values.code}
              onChangeText={(value) => update('code', value)}
              placeholder="123456"
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={OTP_LENGTH}
              onSubmitEditing={verify}
              error={errors.code}
            />

            <PrimaryButton title="Potrdi nov naslov" onPress={verify} loading={submitting} fullWidth />

            <Pressable onPress={cancel} accessibilityRole="button" style={authStyles.linkButton}>
              <Text style={authStyles.link}>Prekliči</Text>
            </Pressable>
          </>
        )}
      </View>
    </ProfileSection>
  );
}
