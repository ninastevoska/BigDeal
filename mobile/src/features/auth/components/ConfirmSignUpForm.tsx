import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import { OTP_LENGTH, validateOtp } from '@/features/auth/authValidation';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { authStyles } from './authStyles';

type Props = {
  email: string;
  onBack: () => void;
};

// Po registraciji uporabnik vnese kodo iz e-pošte. Uspešna potrditev
// ga prijavi, zato zaslon za profil prevzame nadzor sam.
export function ConfirmSignUpForm({ email, onBack }: Props) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit() {
    if (submitting) return;

    const error = validateOtp(code);

    setCodeError(error ?? undefined);
    setMessage(null);

    if (error) return;

    setSubmitting(true);

    try {
      await authRepository.verifySignUp(email, code);
    } catch (verifyError) {
      setMessage({ type: 'error', text: getAuthErrorMessage(verifyError) });
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    if (resending) return;

    setResending(true);
    setMessage(null);

    try {
      await authRepository.resendSignUpCode(email);
      setMessage({ type: 'success', text: 'Poslali smo novo kodo.' });
    } catch (resendError) {
      setMessage({ type: 'error', text: getAuthErrorMessage(resendError) });
    } finally {
      setResending(false);
    }
  }

  return (
    <View style={authStyles.form}>
      <Text style={authStyles.title}>Potrdi e-poštni naslov</Text>
      <Text style={authStyles.description}>
        Na naslov {email} smo poslali {OTP_LENGTH}-mestno kodo. Vnesi jo spodaj.
      </Text>

      <AppInput
        label="Koda iz e-pošte"
        value={code}
        onChangeText={setCode}
        placeholder="123456"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={OTP_LENGTH}
        onSubmitEditing={submit}
        error={codeError}
      />

      {message ? <FormMessage type={message.type} message={message.text} /> : null}

      <PrimaryButton title="Potrdi račun" onPress={submit} loading={submitting} fullWidth />

      <Pressable onPress={resend} disabled={resending} accessibilityRole="button" style={authStyles.linkButton}>
        <Text style={authStyles.link}>Pošlji novo kodo</Text>
      </Pressable>

      <Pressable onPress={onBack} accessibilityRole="button" style={authStyles.linkButton}>
        <Text style={authStyles.link}>‹ Nazaj na prijavo</Text>
      </Pressable>
    </View>
  );
}
