import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { User } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { supabase } from '@/data/supabase/client';
import { createQueryBuilder, type SupabaseMock } from '@/test-utils/supabaseMock';

import {
  authRepository,
  hasPasswordLogin,
  isGoogleUser,
  resetAuthRepositoryCache,
} from '../authRepository';
import { profileRepository } from '../profileRepository';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

const mockOpenAuthSessionAsync = jest.fn<(url: string, redirect: string) => Promise<unknown>>();

jest.mock('expo-web-browser', () => ({
  openAuthSessionAsync: (url: string, redirect: string) => mockOpenAuthSessionAsync(url, redirect),
}));

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `mobiletemp://${path}`,
}));

const mock = supabase as unknown as SupabaseMock;
const ok = { data: {}, error: null };

beforeEach(() => {
  jest.clearAllMocks();
  resetAuthRepositoryCache();
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('prijava in registracija', () => {
  it('prijava pošlje očiščen e-poštni naslov', async () => {
    mock.auth.signInWithPassword.mockResolvedValue(ok);

    await authRepository.signIn('  Ana@Primer.si ', 'Geslo123');

    expect(mock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@primer.si',
      password: 'Geslo123',
    });
  });

  it('napaka pri prijavi se prenese naprej', async () => {
    const error = { code: 'invalid_credentials', message: 'Invalid login credentials' };
    mock.auth.signInWithPassword.mockResolvedValue({ data: {}, error });

    await expect(authRepository.signIn('ana@primer.si', 'x')).rejects.toBe(error);
  });

  it('registracija pošlje ime in priimek kot podatke profila', async () => {
    mock.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [{ provider: 'email' }] }, session: null },
      error: null,
    });

    const result = await authRepository.signUp({
      email: 'Nina@Primer.si',
      password: 'Geslo123',
      firstName: ' Nina ',
      lastName: ' Kranjc ',
    });

    expect(result).toEqual({ needsConfirmation: true });
    expect(mock.auth.signUp).toHaveBeenCalledWith({
      email: 'nina@primer.si',
      password: 'Geslo123',
      options: { data: { first_name: 'Nina', last_name: 'Kranjc' } },
    });
  });

  it('brez potrditve e-pošte je uporabnik takoj prijavljen', async () => {
    mock.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [{}] }, session: { access_token: 't' } },
      error: null,
    });

    await expect(
      authRepository.signUp({ email: 'a@b.si', password: 'Geslo123', firstName: 'A', lastName: 'B' })
    ).resolves.toEqual({ needsConfirmation: false });
  });

  it('obstoječ e-poštni naslov zavrne z user_already_exists', async () => {
    mock.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [] }, session: null },
      error: null,
    });

    await expect(
      authRepository.signUp({ email: 'a@b.si', password: 'Geslo123', firstName: 'A', lastName: 'B' })
    ).rejects.toMatchObject({ code: 'user_already_exists' });
  });

  it('napako registracije prenese naprej', async () => {
    const error = { code: 'weak_password', message: 'weak' };
    mock.auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error });

    await expect(
      authRepository.signUp({ email: 'a@b.si', password: 'x', firstName: 'A', lastName: 'B' })
    ).rejects.toBe(error);
  });

  it('potrdi račun s kodo in pošlje novo kodo', async () => {
    mock.auth.verifyOtp.mockResolvedValue(ok);
    mock.auth.resend.mockResolvedValue(ok);

    await authRepository.verifySignUp(' A@B.si', ' 123456 ');
    await authRepository.resendSignUpCode('A@B.si');

    expect(mock.auth.verifyOtp).toHaveBeenCalledWith({ email: 'a@b.si', token: '123456', type: 'email' });
    expect(mock.auth.resend).toHaveBeenCalledWith({ type: 'signup', email: 'a@b.si' });
  });

  it.each([
    ['verifySignUp', () => authRepository.verifySignUp('a@b.si', '1'), 'verifyOtp'],
    ['resendSignUpCode', () => authRepository.resendSignUpCode('a@b.si'), 'resend'],
    ['requestPasswordReset', () => authRepository.requestPasswordReset('a@b.si'), 'resetPasswordForEmail'],
    ['verifyRecoveryCode', () => authRepository.verifyRecoveryCode('a@b.si', '1'), 'verifyOtp'],
    ['setNewPassword', () => authRepository.setNewPassword('Geslo123'), 'updateUser'],
    ['signOut', () => authRepository.signOut(), 'signOut'],
    ['verifyEmailChange', () => authRepository.verifyEmailChange('a@b.si', '1'), 'verifyOtp'],
  ] as const)('%s prenese napako Supabase', async (_name, call, method) => {
    const error = { code: 'otp_expired', message: 'expired' };
    (mock.auth[method] as jest.Mock<() => Promise<unknown>>).mockResolvedValue({ data: {}, error });

    await expect(call()).rejects.toBe(error);
  });
});

describe('pozabljeno geslo', () => {
  it('pošlje kodo, jo preveri in nastavi novo geslo', async () => {
    mock.auth.resetPasswordForEmail.mockResolvedValue(ok);
    mock.auth.verifyOtp.mockResolvedValue(ok);
    mock.auth.updateUser.mockResolvedValue(ok);

    await authRepository.requestPasswordReset(' Ana@Primer.si');
    await authRepository.verifyRecoveryCode('ana@primer.si', '654321');
    await authRepository.setNewPassword('NovoGeslo1');

    expect(mock.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@primer.si');
    expect(mock.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'ana@primer.si',
      token: '654321',
      type: 'recovery',
    });
    expect(mock.auth.updateUser).toHaveBeenCalledWith({ password: 'NovoGeslo1' });
  });
});

describe('sprememba gesla in e-pošte', () => {
  it('pred spremembo gesla preveri trenutno geslo', async () => {
    mock.auth.signInWithPassword.mockResolvedValue(ok);
    mock.auth.updateUser.mockResolvedValue(ok);

    await authRepository.changePassword('ana@primer.si', 'Staro123', 'Novo1234');

    expect(mock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@primer.si',
      password: 'Staro123',
    });
    expect(mock.auth.updateUser).toHaveBeenCalledWith({ password: 'Novo1234' });
  });

  it('napačno trenutno geslo ne spremeni gesla', async () => {
    mock.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: { code: 'invalid_credentials', message: 'Invalid login credentials' },
    });

    await expect(
      authRepository.changePassword('ana@primer.si', 'napacno', 'Novo1234')
    ).rejects.toMatchObject({ code: 'WRONG_CURRENT_PASSWORD' });
    expect(mock.auth.updateUser).not.toHaveBeenCalled();
  });

  it('drugo napako pri preverjanju gesla prenese naprej', async () => {
    const error = { code: 'over_request_rate_limit', message: 'rate limit' };
    mock.auth.signInWithPassword.mockResolvedValue({ data: {}, error });

    await expect(authRepository.verifyCurrentPassword('a@b.si', 'x')).rejects.toBe(error);
  });

  it('spremembo e-pošte zahteva s trenutnim geslom', async () => {
    mock.auth.signInWithPassword.mockResolvedValue(ok);
    mock.auth.updateUser.mockResolvedValue(ok);

    await authRepository.requestEmailChange({
      currentEmail: 'ana@primer.si',
      newEmail: ' Nova@Primer.si ',
      currentPassword: 'Geslo123',
    });

    expect(mock.auth.signInWithPassword).toHaveBeenCalled();
    expect(mock.auth.updateUser).toHaveBeenCalledWith({ email: 'nova@primer.si' });
  });

  it('uporabnik z Googlom spremeni e-pošto brez gesla', async () => {
    mock.auth.updateUser.mockResolvedValue(ok);

    await authRepository.requestEmailChange({ currentEmail: 'ana@gmail.com', newEmail: 'nova@primer.si' });

    expect(mock.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(mock.auth.updateUser).toHaveBeenCalledWith({ email: 'nova@primer.si' });
  });

  it('isti e-poštni naslov zavrne brez klica Supabase', async () => {
    await expect(
      authRepository.requestEmailChange({ currentEmail: 'ana@primer.si', newEmail: 'ANA@primer.si' })
    ).rejects.toMatchObject({ code: 'SAME_EMAIL' });
    expect(mock.auth.updateUser).not.toHaveBeenCalled();
  });

  it('napako pri spremembi e-pošte prenese naprej', async () => {
    const error = { code: 'email_exists', message: 'exists' };
    mock.auth.updateUser.mockResolvedValue({ data: {}, error });

    await expect(
      authRepository.requestEmailChange({ currentEmail: 'a@b.si', newEmail: 'c@d.si' })
    ).rejects.toBe(error);
  });

  it('nov naslov potrdi s kodo za email_change', async () => {
    mock.auth.verifyOtp.mockResolvedValue(ok);

    await authRepository.verifyEmailChange('Nova@Primer.si', '111222');

    expect(mock.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'nova@primer.si',
      token: '111222',
      type: 'email_change',
    });
  });
});

describe('prijava z Googlom', () => {
  it('preveri, ali je Google vklopljen, in rezultat shrani', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, json: async () => ({ external: { google: true } }) } as Response);

    await expect(authRepository.isGoogleEnabled()).resolves.toBe(true);
    await expect(authRepository.isGoogleEnabled()).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:54321/auth/v1/settings', {
      headers: { apikey: 'sb_publishable_test' },
    });
  });

  it.each([
    ['izklopljen ponudnik', { ok: true, json: async () => ({ external: { google: false } }) }],
    ['napaka strežnika', { ok: false, json: async () => ({}) }],
  ])('%s skrije gumb', async (_name, response) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(response as Response);

    await expect(authRepository.isGoogleEnabled()).resolves.toBe(false);
  });

  it('brez povezave ali nastavitev gumb skrije', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(authRepository.isGoogleEnabled()).resolves.toBe(false);

    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    await expect(authRepository.isGoogleEnabled()).resolves.toBe(false);
  });

  it('na telefonu odpre Google in kodo zamenja za sejo', async () => {
    mock.auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://google.test/auth' }, error: null });
    mock.auth.exchangeCodeForSession.mockResolvedValue(ok);
    mockOpenAuthSessionAsync.mockResolvedValue({
      type: 'success',
      url: 'mobiletemp://profile?code=abc123',
    });

    await expect(authRepository.signInWithGoogle()).resolves.toBe('signed_in');

    expect(mock.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'mobiletemp://profile', skipBrowserRedirect: true },
    });
    expect(mockOpenAuthSessionAsync).toHaveBeenCalledWith('https://google.test/auth', 'mobiletemp://profile');
    expect(mock.auth.exchangeCodeForSession).toHaveBeenCalledWith('abc123');
  });

  it('zaprto okno pomeni preklic', async () => {
    mock.auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://google.test/auth' }, error: null });
    mockOpenAuthSessionAsync.mockResolvedValue({ type: 'cancel' });

    await expect(authRepository.signInWithGoogle()).resolves.toBe('cancelled');
    expect(mock.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('napako iz povratnega naslova prenese naprej', async () => {
    mock.auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://google.test/auth' }, error: null });
    mockOpenAuthSessionAsync.mockResolvedValue({
      type: 'success',
      url: 'mobiletemp://profile?error_description=Access%20denied',
    });

    await expect(authRepository.signInWithGoogle()).rejects.toThrow('Access denied');
  });

  it('brez kode in opisa vrne GOOGLE_SIGN_IN_FAILED', async () => {
    mock.auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://google.test/auth' }, error: null });
    mockOpenAuthSessionAsync.mockResolvedValue({ type: 'success', url: 'mobiletemp://profile' });

    await expect(authRepository.signInWithGoogle()).rejects.toMatchObject({ code: 'GOOGLE_SIGN_IN_FAILED' });
  });

  it('napake Supabase pri Googlu prenese naprej', async () => {
    const error = { code: 'provider_disabled', message: 'disabled' };
    mock.auth.signInWithOAuth.mockResolvedValueOnce({ data: {}, error });
    await expect(authRepository.signInWithGoogle()).rejects.toBe(error);

    mock.auth.signInWithOAuth.mockResolvedValueOnce({ data: { url: null }, error: null });
    await expect(authRepository.signInWithGoogle()).rejects.toMatchObject({ code: 'GOOGLE_SIGN_IN_FAILED' });

    mock.auth.signInWithOAuth.mockResolvedValueOnce({ data: { url: 'https://google.test' }, error: null });
    mockOpenAuthSessionAsync.mockResolvedValue({ type: 'success', url: 'mobiletemp://profile?code=x' });
    mock.auth.exchangeCodeForSession.mockResolvedValue({ data: {}, error });
    await expect(authRepository.signInWithGoogle()).rejects.toBe(error);
  });

  it('na spletu preusmeri na Google in nazaj na /profile', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const previousWindow = (globalThis as { window?: unknown }).window;
    Object.defineProperty(globalThis, 'window', {
      value: { location: { origin: 'http://localhost:8081' } },
      configurable: true,
    });
    mock.auth.signInWithOAuth.mockResolvedValue({ data: {}, error: null });

    try {
      await expect(authRepository.signInWithGoogle()).resolves.toBe('redirected');
      expect(mock.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: 'http://localhost:8081/profile' },
      });

      const error = { code: 'provider_disabled', message: 'disabled' };
      mock.auth.signInWithOAuth.mockResolvedValue({ data: {}, error });
      await expect(authRepository.signInWithGoogle()).rejects.toBe(error);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: previousWindow, configurable: true });
    }
  });
});

describe('vrsta prijave uporabnika', () => {
  const user = (appMetadata: Record<string, unknown>, identities?: { provider: string }[]) =>
    ({ app_metadata: appMetadata, identities }) as unknown as User;

  it('prepozna prijavo z geslom in Googlom', () => {
    expect(hasPasswordLogin(user({ providers: ['email'] }))).toBe(true);
    expect(hasPasswordLogin(user({ providers: ['google'] }))).toBe(false);
    expect(hasPasswordLogin(user({ providers: ['google', 'email'] }))).toBe(true);
    expect(hasPasswordLogin(user({}, [{ provider: 'google' }]))).toBe(false);
    expect(hasPasswordLogin(user({}, [{ provider: 'email' }]))).toBe(true);
    expect(hasPasswordLogin(user({ provider: 'email' }))).toBe(true);

    expect(isGoogleUser(user({ providers: ['google'] }))).toBe(true);
    expect(isGoogleUser(user({ provider: 'google' }))).toBe(true);
    expect(isGoogleUser(user({ providers: ['email'] }))).toBe(false);
  });
});

describe('profileRepository', () => {
  const row = {
    id: 'u1',
    first_name: 'Ana',
    last_name: 'Novak',
    birth_date: '1998-03-04',
    avatar_path: 'u1/a.jpg',
  };

  beforeEach(() => {
    mock.auth.getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  });

  it('naloži profil prijavljenega uporabnika', async () => {
    const builder = createQueryBuilder({ data: row, error: null });
    mock.from.mockReturnValue(builder);

    await expect(profileRepository.getMyProfile()).resolves.toEqual({
      id: 'u1',
      firstName: 'Ana',
      lastName: 'Novak',
      birthDate: '1998-03-04',
      avatarPath: 'u1/a.jpg',
    });
    expect(mock.from).toHaveBeenCalledWith('profiles');
    expect(builder.eq).toHaveBeenCalledWith('id', 'u1');
  });

  it('posodobi ime, priimek in datum rojstva', async () => {
    const builder = createQueryBuilder({ data: { ...row, first_name: 'Anja' }, error: null });
    mock.from.mockReturnValue(builder);

    const saved = await profileRepository.updateMyProfile({
      firstName: ' Anja ',
      lastName: ' Novak ',
      birthDate: null,
    });

    expect(builder.update).toHaveBeenCalledWith({
      first_name: 'Anja',
      last_name: 'Novak',
      birth_date: null,
    });
    expect(builder.eq).toHaveBeenCalledWith('id', 'u1');
    expect(saved.firstName).toBe('Anja');
  });

  it('brez prijave vrne NOT_AUTHENTICATED', async () => {
    mock.auth.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(profileRepository.getMyProfile()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });
  });

  it('napako pri preverjanju prijave prenese naprej', async () => {
    const error = new Error('jwt expired');
    mock.auth.getUser.mockResolvedValue({ data: { user: null }, error });

    await expect(profileRepository.updateMyProfile({ firstName: 'A', lastName: 'B', birthDate: null })).rejects.toBe(error);
  });

  it.each([
    ['getMyProfile', () => profileRepository.getMyProfile()],
    ['updateMyProfile', () => profileRepository.updateMyProfile({ firstName: 'A', lastName: 'B', birthDate: null })],
  ])('%s: manjkajoč profil in napaka baze', async (_name, call) => {
    mock.from.mockReturnValue(createQueryBuilder({ data: null, error: null }));
    await expect(call()).rejects.toMatchObject({ code: 'PROFILE_NOT_FOUND' });

    const error = { code: 'P0001', message: 'INVALID_BIRTH_DATE' };
    mock.from.mockReturnValue(createQueryBuilder({ data: null, error }));
    await expect(call()).rejects.toBe(error);
  });
});
