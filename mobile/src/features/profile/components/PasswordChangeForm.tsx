import { useState } from 'react';
import { View } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import {
  MIN_PASSWORD_LENGTH,
  validatePassword,
  validatePasswordConfirmation,
} from '@/features/auth/authValidation';
import { authStyles } from '@/features/auth/components/authStyles';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { ProfileSection } from './ProfileSection';

type Props = {
  email: string;
};

type Fields = 'current' | 'next' | 'confirmation';

const EMPTY: Record<Fields, string> = { current: '', next: '', confirmation: '' };

// Prikažemo samo uporabnikom, ki se prijavljajo z e-pošto in geslom.
export function PasswordChangeForm({ email }: Props) {
  const [values, setValues] = useState<Record<Fields, string>>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  function update(field: Fields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    if (saving) return;

    const nextErrors: Partial<Record<Fields, string>> = {
      current: values.current ? undefined : 'Vnesi trenutno geslo.',
      next: validatePassword(values.next) ?? undefined,
      confirmation: validatePasswordConfirmation(values.next, values.confirmation) ?? undefined,
    };

    if (!nextErrors.next && values.next && values.next === values.current) {
      nextErrors.next = 'Novo geslo mora biti drugačno od trenutnega.';
    }

    setErrors(nextErrors);
    setMessage(null);

    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);

    try {
      await authRepository.changePassword(email, values.current, values.next);

      setValues(EMPTY);
      setMessage({ type: 'success', text: 'Geslo je spremenjeno.' });
    } catch (error) {
      setMessage({
        type: 'error',
        text: getAuthErrorMessage(error, 'Gesla ni bilo mogoče spremeniti. Poskusi znova.'),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileSection title="Geslo">
      <View style={authStyles.form}>
        <AppInput
          label="Trenutno geslo"
          value={values.current}
          onChangeText={(value) => update('current', value)}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          error={errors.current}
        />

        <AppInput
          label="Novo geslo"
          value={values.next}
          onChangeText={(value) => update('next', value)}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          hint={`Vsaj ${MIN_PASSWORD_LENGTH} znakov, vsaj ena črka in ena številka.`}
          error={errors.next}
        />

        <AppInput
          label="Ponovi novo geslo"
          value={values.confirmation}
          onChangeText={(value) => update('confirmation', value)}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={save}
          error={errors.confirmation}
        />

        {message ? <FormMessage type={message.type} message={message.text} /> : null}

        <PrimaryButton title="Spremeni geslo" onPress={save} loading={saving} fullWidth />
      </View>
    </ProfileSection>
  );
}
