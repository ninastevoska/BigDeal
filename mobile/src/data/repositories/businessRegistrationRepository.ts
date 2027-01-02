import { supabase } from '@/data/supabase/client';

// Registracija novega podjetja (register_business). Uporabnik postane
// lastnik, podjetje pa ima status PENDING, dokler ga ne potrdi admin.

export type BusinessRegistrationInput = {
  name: string;
  legalName: string;
  registrationNumber: string;
  taxNumber: string;
  email: string;
  phone: string;
  locationName: string;
  streetAddress: string;
  postalCode: string;
  city: string;
  latitude: number;
  longitude: number;
};

function optional(value: string): string | undefined {
  const trimmed = value.trim();

  return trimmed ? trimmed : undefined;
}

export const businessRegistrationRepository = {
  async registerBusiness(input: BusinessRegistrationInput): Promise<string> {
    const { data, error } = await supabase.rpc('register_business', {
      p_name: input.name.trim(),
      p_legal_name: input.legalName.trim(),
      p_registration_number: input.registrationNumber.trim(),
      p_tax_number: input.taxNumber.trim(),
      p_email: input.email.trim(),
      p_location_name: input.locationName.trim() || input.name.trim(),
      p_street_address: input.streetAddress.trim(),
      p_city: input.city.trim(),
      p_postal_code: input.postalCode.trim(),
      p_latitude: input.latitude,
      p_longitude: input.longitude,
      p_phone: optional(input.phone),
    });

    if (error) throw error;

    return data as string;
  },
};

export function getBusinessRegistrationErrorMessage(error: unknown): string {
  const message =
    error && typeof error === 'object' && typeof (error as { message?: unknown }).message === 'string'
      ? (error as { message: string }).message
      : '';

  switch (message) {
    case 'BUSINESS_ALREADY_REGISTERED':
      return 'Podjetje s to matično ali davčno številko je že registrirano.';
    case 'INVALID_COORDINATES':
      return 'Lokacija poslovalnice ni veljavna. Preveri koordinate.';
    case 'VALIDATION_ERROR':
      return 'Nekateri podatki niso veljavni. Preveri obrazec.';
    case 'NOT_AUTHENTICATED':
      return 'Za registracijo podjetja se prijavi.';
    default:
      return /network request failed|failed to fetch/i.test(message)
        ? 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.'
        : 'Podjetja ni bilo mogoče registrirati. Poskusi znova.';
  }
}
