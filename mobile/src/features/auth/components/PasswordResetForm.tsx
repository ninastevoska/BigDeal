import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import {
  MIN_PASSWORD_LENGTH,
  OTP_LENGTH,
  validateEmail,
  validateOtp,
  validatePassword,
  validatePasswordConfirmation,
} from '@/features/auth/authValidation';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { authStyles } from './authStyles';

type Props = {
  initialEmail?: string;
  onBack: () => void;
  // Med nastavljanjem novega gesla je uporabnik že prijavljen, zato
  // nadrejeni zaslon počaka, da postopek konča.
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
};

type Fields = 'code' | 'password' | 'confirmation';

export function PasswordResetForm({ initialEmail = '', onBack, onBusyChange, onDone }: Props) {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string>();
  const [values, setValues] = useState<Record<Fields, string>>({
    code: '',
    password: '',
    confirmation: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Koda velja samo enkrat: ko je potrjena, ob ponovnem poskusu
  // nastavimo samo geslo.
  const [codeVerified, setCodeVerified] = useState(false);

  async function requestCode() {
    if (submitting) return;

    const error = validateEmail(email);

    setEmailError(error ?? undefined);
    setMessage(null);

    if (error) return;

    setSubmitting(true);

    try {
      await authRepository.requestPasswordReset(email);
      setStep('code');
      setCodeVerified(false);
      setMessage({
        type: 'success',
        text: `Če račun z naslovom ${email.trim()} obstaja, smo nanj poslali kodo.`,
      });
    } catch (requestError) {
      setMessage({ type: 'error', text: getAuthErrorMessage(requestError) });
    } finally {
      setSubmitting(false);
    }
  }

  async function resetPassword() {
    if (submitting) return;

    const nextErrors: Partial<Record<Fields, string>> = {
      code: codeVerified ? undefined : validateOtp(values.code) ?? undefined,
      password: validatePassword(values.password) ?? undefined,
      confirmation:
        validatePasswordConfirmation(values.password, values.confirmation) ?? undefined,
    };

    setErrors(nextErrors);
    setMessage(null);

    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    onBusyChange(true);

    let verified = codeVerified;

    try {
      if (!verified) {
        await authRepository.verifyRecoveryCode(email, values.code);
        verified = true;
        setCodeVerified(true);
      }

      await authRepository.setNewPassword(values.password);
      setStep('done');
    } catch (resetError) {
      setMessage({ type: 'error', text: getAuthErrorMessage(resetError) });

      // Dokler koda ni potrjena, uporabnik ni prijavljen.
      if (!verified) onBusyChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'done') {
    return (
      <View style={authStyles.form}>
        <FormMessage type="success" message="Geslo je spremenjeno. Prijavljen si z novim geslom." />
        <PrimaryButton title="Na moj profil" onPress={onDone} fullWidth />
      </View>
    );
  }

  return (
    <View style={authStyles.form}>
      <Text style={authStyles.title}>Ponastavitev gesla</Text>

      {step === 'email' ? (
        <>
          <Text style={authStyles.description}>
            Vnesi e-poštni naslov računa. Poslali ti bomo kodo za nastavitev novega gesla.
          </Text>

          <AppInput
            label="E-poštni naslov"
            value={email}
            onChangeText={setEmail}
            placeholder="ime@primer.si"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            onSubmitEditing={requestCode}
            error={emailError}
          />

          {message ? <FormMessage type={message.type} message={message.text} /> : null}

          <PrimaryButton title="Pošlji kodo" onPress={requestCode} loading={submitting} fullWidth />
        </>
      ) : (
        <>
          {message ? <FormMessage type={message.type} message={message.text} /> : null}

          {codeVerified ? null : (
          <AppInput
            label="Koda iz e-pošte"
            value={values.code}
            onChangeText={(code) => setValues((current) => ({ ...current, code }))}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={OTP_LENGTH}
            error={errors.code}
          />
          )}

          <AppInput
            label="Novo geslo"
            value={values.password}
            onChangeText={(password) => setValues((current) => ({ ...current, password }))}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            hint={`Vsaj ${MIN_PASSWORD_LENGTH} znakov, vsaj ena črka in ena številka.`}
            error={errors.password}
          />

          <AppInput
            label="Ponovi novo geslo"
            value={values.confirmation}
            onChangeText={(confirmation) => setValues((current) => ({ ...current, confirmation }))}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={resetPassword}
            error={errors.confirmation}
          />

          <PrimaryButton title="Nastavi novo geslo" onPress={resetPassword} loading={submitting} fullWidth />

          {codeVerified ? null : (
            <Pressable onPress={requestCode} accessibilityRole="button" style={authStyles.linkButton}>
              <Text style={authStyles.link}>Pošlji novo kodo</Text>
            </Pressable>
          )}
        </>
      )}

      <Pressable onPress={onBack} accessibilityRole="button" style={authStyles.linkButton}>
        <Text style={authStyles.link}>‹ Nazaj na prijavo</Text>
      </Pressable>
    </View>
  );
}
