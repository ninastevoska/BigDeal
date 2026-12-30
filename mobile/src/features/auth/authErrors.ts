// Napake Supabase Auth in baze pretvorimo v razumljiva sporočila.
// Supabase vrača kodo v error.code (npr. invalid_credentials), starejši
// odgovori pa samo besedilo v error.message, zato preverimo oboje.

type ErrorLike = {
  code?: unknown;
  message?: unknown;
  status?: unknown;
};

function readError(error: unknown): { code: string; message: string } {
  if (error && typeof error === 'object') {
    const value = error as ErrorLike;

    return {
      code: typeof value.code === 'string' ? value.code : '',
      message: typeof value.message === 'string' ? value.message : '',
    };
  }

  return { code: '', message: '' };
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Napačen e-poštni naslov ali geslo.',
  email_not_confirmed: 'E-poštni naslov še ni potrjen. Vnesi kodo, ki smo ti jo poslali.',
  user_already_exists: 'Račun s tem e-poštnim naslovom že obstaja. Prijavi se.',
  email_exists: 'Ta e-poštni naslov že uporablja drug račun.',
  weak_password: 'Geslo je prešibko. Uporabi vsaj 8 znakov s črkami in številkami.',
  same_password: 'Novo geslo mora biti drugačno od trenutnega.',
  otp_expired: 'Koda je napačna ali je potekla. Zahtevaj novo kodo.',
  over_email_send_rate_limit: 'Poslali smo že preveč sporočil. Poskusi znova čez nekaj minut.',
  over_request_rate_limit: 'Preveč poskusov. Poskusi znova čez nekaj minut.',
  email_address_invalid: 'Vnesi veljaven e-poštni naslov.',
  signup_disabled: 'Registracija trenutno ni mogoča.',
  provider_disabled: 'Prijava z Google računom ni vklopljena.',
  user_not_found: 'Računa s tem e-poštnim naslovom ni.',
  session_not_found: 'Seja je potekla. Prijavi se znova.',
  session_expired: 'Seja je potekla. Prijavi se znova.',
  reauthentication_needed: 'Za to spremembo se prijavi znova.',
  // Napake iz aplikacije in baze
  WRONG_CURRENT_PASSWORD: 'Trenutno geslo ni pravilno.',
  NOT_AUTHENTICATED: 'Za to dejanje se prijavi.',
  PROFILE_NOT_FOUND: 'Profila ni bilo mogoče najti. Prijavi se znova.',
  INVALID_BIRTH_DATE: 'Datum rojstva ne more biti v prihodnosti.',
  GOOGLE_SIGN_IN_FAILED: 'Prijava z Google računom ni uspela. Poskusi znova.',
  SAME_EMAIL: 'To je že tvoj trenutni e-poštni naslov.',
};

// Supabase v nekaterih primerih (npr. starejši odzivi) ne vrne kode.
const MESSAGE_PATTERNS: [RegExp, string][] = [
  [/invalid login credentials/i, 'invalid_credentials'],
  [/email not confirmed/i, 'email_not_confirmed'],
  [/already (been )?registered|already exists/i, 'user_already_exists'],
  [/token has expired or is invalid/i, 'otp_expired'],
  [/should be different/i, 'same_password'],
  [/rate limit/i, 'over_email_send_rate_limit'],
  [/provider is not enabled|unsupported provider/i, 'provider_disabled'],
  [/password should/i, 'weak_password'],
  [/network request failed|failed to fetch|fetch failed/i, 'NETWORK'],
];

export function getAuthErrorCode(error: unknown): string {
  const { code, message } = readError(error);

  if (code && (MESSAGES[code] || code === 'NETWORK')) return code;
  if (message && MESSAGES[message]) return message;

  for (const [pattern, mapped] of MESSAGE_PATTERNS) {
    if (pattern.test(message)) return mapped;
  }

  // Kršitev omejitev v bazi (npr. predolgo ime ali datum pred 1900).
  if (code === '23514') return 'INVALID_PROFILE_DATA';

  return code || 'UNKNOWN';
}

export function getAuthErrorMessage(
  error: unknown,
  fallback = 'Prišlo je do napake. Poskusi znova.'
): string {
  const code = getAuthErrorCode(error);

  if (code === 'NETWORK') {
    return 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.';
  }

  if (code === 'INVALID_PROFILE_DATA') {
    return 'Podatki profila niso veljavni. Preveri ime, priimek in datum rojstva.';
  }

  return MESSAGES[code] ?? fallback;
}
