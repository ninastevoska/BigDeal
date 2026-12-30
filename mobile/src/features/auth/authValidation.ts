// Preverjanje vnosov za registracijo, prijavo in urejanje profila.
// Pravila se ujemajo z nastavitvami v supabase/config.jsonc
// (geslo vsaj 8 znakov s črkami in številkami) in z bazo
// (ime in priimek do 100 znakov, datum rojstva od 1900 do danes).

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 100;
export const OTP_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): string | null {
  const value = email.trim();

  if (!value) return 'Vnesi e-poštni naslov.';
  if (!EMAIL_PATTERN.test(value)) return 'Vnesi veljaven e-poštni naslov.';

  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Vnesi geslo.';

  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Geslo mora imeti vsaj ${MIN_PASSWORD_LENGTH} znakov.`;
  }

  if (!/[A-Za-zČŠŽčšž]/.test(password) || !/\d/.test(password)) {
    return 'Geslo mora vsebovati vsaj eno črko in eno številko.';
  }

  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string
): string | null {
  if (!confirmation) return 'Ponovi geslo.';
  if (password !== confirmation) return 'Gesli se ne ujemata.';

  return null;
}

export function validateName(value: string, label: 'Ime' | 'Priimek'): string | null {
  const name = value.trim();

  if (!name) return `${label} je obvezno.`;

  if (name.length > MAX_NAME_LENGTH) {
    return `${label} je lahko dolgo največ ${MAX_NAME_LENGTH} znakov.`;
  }

  return null;
}

export function validateOtp(code: string): string | null {
  const value = code.trim();

  if (!value) return 'Vnesi kodo iz e-pošte.';

  if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value)) {
    return `Koda ima ${OTP_LENGTH} številk.`;
  }

  return null;
}

// Datum rojstva uporabnik vnese kot DD. MM. LLLL (presledki in pike
// niso obvezni, npr. 4.3.1998), v bazi pa ga hranimo kot LLLL-MM-DD.
export type BirthDateResult =
  | { value: string | null; error: null }
  | { value: null; error: string };

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseBirthDate(input: string, today: Date = new Date()): BirthDateResult {
  const value = input.trim();

  if (!value) return { value: null, error: null };

  const match = /^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})\.?$/.exec(value);

  if (!match) {
    return { value: null, error: 'Vnesi datum v obliki DD. MM. LLLL.' };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return { value: null, error: 'Ta datum ne obstaja.' };
  }

  if (year < 1900) {
    return { value: null, error: 'Datum rojstva ne more biti pred letom 1900.' };
  }

  const iso = toIsoDate(date);

  if (iso > toIsoDate(today)) {
    return { value: null, error: 'Datum rojstva ne more biti v prihodnosti.' };
  }

  return { value: iso, error: null };
}

export function formatBirthDate(isoDate: string | null): string {
  if (!isoDate) return '';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);

  if (!match) return '';

  return `${match[3]}. ${match[2]}. ${match[1]}`;
}
