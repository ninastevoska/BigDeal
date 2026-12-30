import { useState } from 'react';
import { View } from 'react-native';

import { profileRepository, type UserProfile } from '@/data/repositories/profileRepository';
import { getAuthErrorMessage } from '@/features/auth/authErrors';
import { formatBirthDate, parseBirthDate, validateName } from '@/features/auth/authValidation';
import { authStyles } from '@/features/auth/components/authStyles';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { ProfileSection } from './ProfileSection';

type Props = {
  profile: UserProfile;
  onSaved: (profile: UserProfile) => void;
};

type Fields = 'firstName' | 'lastName' | 'birthDate';

export function PersonalDetailsForm({ profile, onSaved }: Props) {
  const [values, setValues] = useState<Record<Fields, string>>({
    firstName: profile.firstName,
    lastName: profile.lastName,
    birthDate: formatBirthDate(profile.birthDate),
  });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  function update(field: Fields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setMessage(null);
  }

  async function save() {
    if (saving) return;

    const birthDate = parseBirthDate(values.birthDate);
    const nextErrors: Partial<Record<Fields, string>> = {
      firstName: validateName(values.firstName, 'Ime') ?? undefined,
      lastName: validateName(values.lastName, 'Priimek') ?? undefined,
      birthDate: birthDate.error ?? undefined,
    };

    setErrors(nextErrors);
    setMessage(null);

    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);

    try {
      const saved = await profileRepository.updateMyProfile({
        firstName: values.firstName,
        lastName: values.lastName,
        birthDate: birthDate.value,
      });

      setValues({
        firstName: saved.firstName,
        lastName: saved.lastName,
        birthDate: formatBirthDate(saved.birthDate),
      });
      setMessage({ type: 'success', text: 'Osebni podatki so shranjeni.' });
      onSaved(saved);
    } catch (error) {
      setMessage({
        type: 'error',
        text: getAuthErrorMessage(error, 'Podatkov ni bilo mogoče shraniti. Poskusi znova.'),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileSection title="Osebni podatki">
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
          label="Datum rojstva"
          value={values.birthDate}
          onChangeText={(value) => update('birthDate', value)}
          placeholder="DD. MM. LLLL"
          keyboardType="numbers-and-punctuation"
          autoComplete="birthdate-full"
          hint="Neobvezno. Primer: 04. 03. 1998"
          error={errors.birthDate}
        />

        {message ? <FormMessage type={message.type} message={message.text} /> : null}

        <PrimaryButton title="Shrani podatke" onPress={save} loading={saving} fullWidth />
      </View>
    </ProfileSection>
  );
}
