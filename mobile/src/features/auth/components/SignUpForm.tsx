import { useState } from 'react';
import { Text, View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import {
  MIN_PASSWORD_LENGTH,
  validateEmail,
  validateName,
  validatePassword,
  validatePasswordConfirmation,
} from '@/features/auth/authValidation';
import { GoogleSignInButton } from '@/features/auth/components/GoogleSignInButton';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { authStyles } from './authStyles';

type Props = {
  onNeedsConfirmation: (email: string) => void;
};

type Fields = 'firstName' | 'lastName' | 'email' | 'password' | 'confirmation';

export function SignUpForm({ onNeedsConfirmation }: Props) {
  const [values, setValues] = useState<Record<Fields, string>>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmation: '',
  });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field: Fields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit() {
    if (submitting) return;

    const nextErrors: Partial<Record<Fields, string>> = {
      firstName: validateName(values.firstName, 'Ime') ?? undefined,
      lastName: validateName(values.lastName, 'Priimek') ?? undefined,
      email: validateEmail(values.email) ?? undefined,
      password: validatePassword(values.password) ?? undefined,
      confirmation:
        validatePasswordConfirmation(values.password, values.confirmation) ?? undefined,
    };

    setErrors(nextErrors);
    setFormError('');

    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);

    try {
      const { needsConfirmation } = await authRepository.signUp({
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
      });

      // Brez potrditve Supabase uporabnika takoj prijavi.
      if (needsConfirmation) onNeedsConfirmation(values.email.trim());
    } catch (error) {
      setFormError(getAuthErrorMessage(error, 'Registracija ni uspela. Poskusi znova.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={authStyles.form}>
      <View style={authStyles.row}>
        <View style={authStyles.rowItem}>
          <AppInput
            label="Ime"
            value={values.firstName}
            onChangeText={(value) => update('firstName', value)}
            autoComplete="given-name"
            textContentType="givenName"
            error={errors.firstName}
          />
        </View>
        <View style={authStyles.rowItem}>
          <AppInput
            label="Priimek"
            value={values.lastName}
            onChangeText={(value) => update('lastName', value)}
            autoComplete="family-name"
            textContentType="familyName"
            error={errors.lastName}
          />
        </View>
      </View>

      <AppInput
        label="E-poštni naslov"
        value={values.email}
        onChangeText={(value) => update('email', value)}
        placeholder="ime@primer.si"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={errors.email}
      />

      <AppInput
        label="Geslo"
        value={values.password}
        onChangeText={(value) => update('password', value)}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        hint={`Vsaj ${MIN_PASSWORD_LENGTH} znakov, vsaj ena črka in ena številka.`}
        error={errors.password}
      />

      <AppInput
        label="Ponovi geslo"
        value={values.confirmation}
        onChangeText={(value) => update('confirmation', value)}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
        error={errors.confirmation}
      />

      {formError ? <FormMessage type="error" message={formError} /> : null}

      <PrimaryButton title="Ustvari račun" onPress={submit} loading={submitting} fullWidth />

      <Text style={authStyles.description}>
        Na e-poštni naslov ti bomo poslali kodo za potrditev računa.
      </Text>

      <GoogleSignInButton disabled={submitting} onError={setFormError} />
    </View>
  );
}
