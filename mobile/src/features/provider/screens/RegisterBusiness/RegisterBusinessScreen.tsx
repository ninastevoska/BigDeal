import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  businessRegistrationRepository,
  getBusinessRegistrationErrorMessage,
  type BusinessRegistrationInput,
} from '@/data/repositories/businessRegistrationRepository';
import { validateEmail } from '@/features/auth/authValidation';
import { ProfileSection } from '@/features/profile/components/ProfileSection';
import { AppIcon } from '@/shared/components/AppIcon';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { useUserLocation } from '@/shared/hooks/useUserLocation';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Fields =
  | 'name'
  | 'legalName'
  | 'registrationNumber'
  | 'taxNumber'
  | 'email'
  | 'phone'
  | 'locationName'
  | 'streetAddress'
  | 'postalCode'
  | 'city'
  | 'latitude'
  | 'longitude';

const EMPTY: Record<Fields, string> = {
  name: '',
  legalName: '',
  registrationNumber: '',
  taxNumber: '',
  email: '',
  phone: '',
  locationName: '',
  streetAddress: '',
  postalCode: '',
  city: '',
  latitude: '',
  longitude: '',
};

const REQUIRED: [Fields, string][] = [
  ['name', 'Vnesi ime podjetja.'],
  ['legalName', 'Vnesi uradni naziv podjetja.'],
  ['registrationNumber', 'Vnesi matično številko.'],
  ['taxNumber', 'Vnesi davčno številko.'],
  ['streetAddress', 'Vnesi naslov poslovalnice.'],
  ['city', 'Vnesi kraj.'],
];

// Decimalna vejica je v Sloveniji pogosta, zato jo sprejmemo.
function parseCoordinate(value: string): number | null {
  const normalized = value.trim().replace(',', '.');

  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;

  return Number(normalized);
}

export function validateBusinessRegistration(
  values: Record<Fields, string>
): Partial<Record<Fields, string>> {
  const errors: Partial<Record<Fields, string>> = {};

  for (const [field, message] of REQUIRED) {
    if (!values[field].trim()) errors[field] = message;
  }

  if (values.name.trim().length > 150) errors.name = 'Ime je lahko dolgo največ 150 znakov.';
  if (values.legalName.trim().length > 250) {
    errors.legalName = 'Uradni naziv je lahko dolg največ 250 znakov.';
  }

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (!/^\d{4}$/.test(values.postalCode.trim())) {
    errors.postalCode = 'Poštna številka ima 4 številke.';
  }

  const latitude = parseCoordinate(values.latitude);
  const longitude = parseCoordinate(values.longitude);

  if (latitude === null || latitude < -90 || latitude > 90) {
    errors.latitude = 'Vnesi zemljepisno širino med -90 in 90 (npr. 46.5547).';
  }

  if (longitude === null || longitude < -180 || longitude > 180) {
    errors.longitude = 'Vnesi zemljepisno dolžino med -180 in 180 (npr. 15.6459).';
  }

  return errors;
}

type Props = {
  onRegistered: (businessId: string) => void;
};

// Obrazec za registracijo podjetja in prve poslovalnice. Podjetje
// po oddaji čaka na potrditev administratorja.
export default function RegisterBusinessScreen({ onRegistered }: Props) {
  const [values, setValues] = useState<Record<Fields, string>>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [formError, setFormError] = useState('');
  const [locationMessage, setLocationMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { loading: locating, requestLocation } = useUserLocation();

  function update(field: Fields, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function fillCurrentLocation() {
    setLocationMessage('');

    const coordinates = await requestLocation();

    if (!coordinates) {
      setLocationMessage(
        'Lokacije ni bilo mogoče pridobiti. Dovoli dostop do lokacije ali vnesi koordinate ročno.'
      );
      return;
    }

    setValues((current) => ({
      ...current,
      latitude: coordinates.latitude.toFixed(6),
      longitude: coordinates.longitude.toFixed(6),
    }));
    setErrors((current) => ({ ...current, latitude: undefined, longitude: undefined }));
  }

  async function submit() {
    if (submitting) return;

    const nextErrors = validateBusinessRegistration(values);

    setErrors(nextErrors);
    setFormError('');

    if (Object.values(nextErrors).some(Boolean)) {
      setFormError('Preveri označena polja.');
      return;
    }

    const input: BusinessRegistrationInput = {
      ...values,
      latitude: parseCoordinate(values.latitude) as number,
      longitude: parseCoordinate(values.longitude) as number,
    };

    setSubmitting(true);

    try {
      const businessId = await businessRegistrationRepository.registerBusiness(input);

      setValues(EMPTY);
      onRegistered(businessId);
    } catch (error) {
      setFormError(getBusinessRegistrationErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.intro}>
        Po oddaji postaneš lastnik podjetja. Podjetje pregleda administrator. Do potrditve lahko
        pripravljaš ponudbe, objaviti pa jih še ne moreš.
      </Text>

      <ProfileSection title="Podatki o podjetju">
        <View style={styles.form}>
          <AppInput
            label="Ime podjetja"
            value={values.name}
            onChangeText={(value) => update('name', value)}
            placeholder="Pekarna Zlato Zrno"
            hint="Ime, ki ga vidijo kupci."
            error={errors.name}
          />
          <AppInput
            label="Uradni naziv"
            value={values.legalName}
            onChangeText={(value) => update('legalName', value)}
            placeholder="Zlato Zrno d.o.o."
            error={errors.legalName}
          />
          <View style={styles.row}>
            <View style={styles.rowItem}>
              <AppInput
                label="Matična številka"
                value={values.registrationNumber}
                onChangeText={(value) => update('registrationNumber', value)}
                keyboardType="number-pad"
                error={errors.registrationNumber}
              />
            </View>
            <View style={styles.rowItem}>
              <AppInput
                label="Davčna številka"
                value={values.taxNumber}
                onChangeText={(value) => update('taxNumber', value)}
                placeholder="SI12345678"
                autoCapitalize="characters"
                error={errors.taxNumber}
              />
            </View>
          </View>
          <AppInput
            label="E-pošta podjetja"
            value={values.email}
            onChangeText={(value) => update('email', value)}
            placeholder="info@podjetje.si"
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email}
          />
          <AppInput
            label="Telefon"
            value={values.phone}
            onChangeText={(value) => update('phone', value)}
            keyboardType="phone-pad"
            hint="Neobvezno."
          />
        </View>
      </ProfileSection>

      <ProfileSection
        title="Poslovalnica"
        description="Kje kupci prevzamejo ponudbe. Več poslovalnic lahko dodaš pozneje."
      >
        <View style={styles.form}>
          <AppInput
            label="Ime poslovalnice"
            value={values.locationName}
            onChangeText={(value) => update('locationName', value)}
            placeholder="npr. Pekarna Center"
            hint="Neobvezno. Če ga ne vneseš, uporabimo ime podjetja."
          />
          <AppInput
            label="Ulica in hišna številka"
            value={values.streetAddress}
            onChangeText={(value) => update('streetAddress', value)}
            autoComplete="street-address"
            error={errors.streetAddress}
          />
          <View style={styles.row}>
            <View style={styles.postal}>
              <AppInput
                label="Poštna številka"
                value={values.postalCode}
                onChangeText={(value) => update('postalCode', value)}
                keyboardType="number-pad"
                maxLength={4}
                autoComplete="postal-code"
                error={errors.postalCode}
              />
            </View>
            <View style={styles.rowItem}>
              <AppInput
                label="Kraj"
                value={values.city}
                onChangeText={(value) => update('city', value)}
                error={errors.city}
              />
            </View>
          </View>

          <Text style={styles.label}>Lokacija na zemljevidu</Text>
          <Text style={styles.hint}>
            Če si v poslovalnici, uporabi trenutno lokacijo. Sicer koordinate poišči na
            zemljevidu (npr. Google Zemljevidi: desni klik na poslovalnico).
          </Text>

          <Pressable
            onPress={fillCurrentLocation}
            disabled={locating}
            accessibilityRole="button"
            accessibilityState={{ busy: locating, disabled: locating }}
            style={({ pressed }) => [styles.locate, (pressed || locating) && styles.pressed]}
          >
            <AppIcon name="locate-fixed" size={18} color={colors.primary} />
            <Text style={styles.locateText}>
              {locating ? 'Iščem lokacijo ...' : 'Uporabi mojo trenutno lokacijo'}
            </Text>
          </Pressable>

          {locationMessage ? <FormMessage type="error" message={locationMessage} /> : null}

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <AppInput
                label="Zemljepisna širina"
                value={values.latitude}
                onChangeText={(value) => update('latitude', value)}
                placeholder="46.5547"
                keyboardType="numbers-and-punctuation"
                error={errors.latitude}
              />
            </View>
            <View style={styles.rowItem}>
              <AppInput
                label="Zemljepisna dolžina"
                value={values.longitude}
                onChangeText={(value) => update('longitude', value)}
                placeholder="15.6459"
                keyboardType="numbers-and-punctuation"
                error={errors.longitude}
              />
            </View>
          </View>
        </View>
      </ProfileSection>

      {formError ? <FormMessage type="error" message={formError} /> : null}

      <PrimaryButton title="Oddaj v preverjanje" onPress={submit} loading={submitting} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  intro: { ...typography.bodySmall, color: colors.textSecondary },
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  rowItem: { flex: 1 },
  postal: { width: 130 },
  label: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },
  hint: { ...typography.caption, color: colors.textSecondary, marginTop: -spacing.md },
  locate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  locateText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
});
