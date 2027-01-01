import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import type { User } from '@supabase/supabase-js';

import { supabase } from '@/data/supabase/client';

// Registracija, prijava in upravljanje računa prek Supabase Auth.
// Potrditev računa, ponastavitev gesla in sprememba e-pošte delujejo
// s 6-mestno kodo iz e-pošte (predloge v supabase/templates), zato
// ne potrebujemo povezav nazaj v aplikacijo. Povezavo nazaj uporablja
// samo prijava z Googlom.

export type SignUpInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  // Uporabnik želi po potrditvi računa ustvariti podjetje.
  wantsBusiness?: boolean;
};

export type GoogleSignInResult = 'signed_in' | 'cancelled' | 'redirected';

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

function fail(code: string): never {
  throw Object.assign(new Error(code), { code });
}

let googleEnabledCache: boolean | null = null;

export const authRepository = {
  async signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({
      email: normalize(email),
      password,
    });

    if (error) throw error;
  },

  // Vrne needsConfirmation, ko mora uporabnik vnesti kodo iz e-pošte.
  async signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }> {
    const { data, error } = await supabase.auth.signUp({
      email: normalize(input.email),
      password: input.password,
      options: {
        data: {
          first_name: input.firstName.trim(),
          last_name: input.lastName.trim(),
          ...(input.wantsBusiness ? { wants_business: true } : {}),
        },
      },
    });

    if (error) throw error;

    // Ko je potrditev vklopljena, Supabase za obstoječ naslov ne vrne
    // napake, ampak uporabnika brez identitet.
    if (data.user && data.user.identities?.length === 0) {
      fail('user_already_exists');
    }

    return { needsConfirmation: !data.session };
  },

  async verifySignUp(email: string, code: string): Promise<void> {
    const { error } = await supabase.auth.verifyOtp({
      email: normalize(email),
      token: code.trim(),
      type: 'email',
    });

    if (error) throw error;
  },

  async resendSignUpCode(email: string): Promise<void> {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalize(email),
    });

    if (error) throw error;
  },

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(normalize(email));

    if (error) throw error;
  },

  // Koda iz e-pošte uporabnika prijavi. Novo geslo nato nastavimo
  // s setNewPassword (ločeno, da lahko ob napaki poskusimo znova).
  async verifyRecoveryCode(email: string, code: string): Promise<void> {
    const { error } = await supabase.auth.verifyOtp({
      email: normalize(email),
      token: code.trim(),
      type: 'recovery',
    });

    if (error) throw error;
  },

  async setNewPassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) throw error;
  },

  // Gumb za Google prikažemo samo, če je ponudnik vklopljen v Supabase.
  async isGoogleEnabled(): Promise<boolean> {
    if (googleEnabledCache !== null) return googleEnabledCache;

    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) return false;

    try {
      const response = await fetch(`${url}/auth/v1/settings`, {
        headers: { apikey: key },
      });

      if (!response.ok) return false;

      const settings = (await response.json()) as { external?: { google?: boolean } };

      googleEnabledCache = settings.external?.google === true;
    } catch {
      return false;
    }

    return googleEnabledCache;
  },

  async signInWithGoogle(): Promise<GoogleSignInResult> {
    // Na spletu Supabase preusmeri celotno stran in ob vrnitvi sam
    // prebere kodo iz naslova (detectSessionInUrl).
    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/profile` },
      });

      if (error) throw error;

      return 'redirected';
    }

    const redirectTo = Linking.createURL('profile');

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });

    if (error) throw error;
    if (!data?.url) fail('GOOGLE_SIGN_IN_FAILED');

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type !== 'success') return 'cancelled';

    const returned = new URL(result.url);
    const code = returned.searchParams.get('code');

    if (!code) {
      const description = returned.searchParams.get('error_description');

      throw Object.assign(new Error(description ?? 'GOOGLE_SIGN_IN_FAILED'), {
        code: description ? '' : 'GOOGLE_SIGN_IN_FAILED',
      });
    }

    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) throw exchangeError;

    return 'signed_in';
  },

  // Ko uporabnik podjetje ustvari ali korak preskoči, želje ne
  // prikazujemo več.
  async clearBusinessIntent(): Promise<void> {
    const { error } = await supabase.auth.updateUser({ data: { wants_business: false } });

    if (error) throw error;
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  },

  // Pred spremembo gesla ali e-pošte preverimo trenutno geslo.
  async verifyCurrentPassword(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({
      email: normalize(email),
      password,
    });

    if (error) {
      if (
        error.code === 'invalid_credentials' ||
        /invalid login credentials/i.test(error.message)
      ) {
        fail('WRONG_CURRENT_PASSWORD');
      }

      throw error;
    }
  },

  async changePassword(
    email: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    await authRepository.verifyCurrentPassword(email, currentPassword);
    await authRepository.setNewPassword(newPassword);
  },

  // Na nov naslov pošljemo kodo. Uporabniki z geslom morajo najprej
  // vnesti trenutno geslo.
  async requestEmailChange(input: {
    currentEmail: string;
    newEmail: string;
    currentPassword?: string;
  }): Promise<void> {
    const newEmail = normalize(input.newEmail);

    if (newEmail === normalize(input.currentEmail)) fail('SAME_EMAIL');

    if (input.currentPassword !== undefined) {
      await authRepository.verifyCurrentPassword(input.currentEmail, input.currentPassword);
    }

    const { error } = await supabase.auth.updateUser({ email: newEmail });

    if (error) throw error;
  },

  async verifyEmailChange(newEmail: string, code: string): Promise<void> {
    const { error } = await supabase.auth.verifyOtp({
      email: normalize(newEmail),
      token: code.trim(),
      type: 'email_change',
    });

    if (error) throw error;
  },
};

// Uporabnik, ki se prijavlja samo z Googlom, nima gesla.
export function hasPasswordLogin(user: User): boolean {
  const providers = user.app_metadata?.providers;

  if (Array.isArray(providers)) return providers.includes('email');

  if (user.identities?.length) {
    return user.identities.some((identity) => identity.provider === 'email');
  }

  return user.app_metadata?.provider === 'email';
}

// Ob registraciji je uporabnik izbral »Želim postati ponudnik«.
export function wantsBusinessSetup(user: User): boolean {
  return user.user_metadata?.wants_business === true;
}

export function isGoogleUser(user: User): boolean {
  const providers = user.app_metadata?.providers;

  return (
    (Array.isArray(providers) && providers.includes('google')) ||
    user.app_metadata?.provider === 'google'
  );
}

// Samo za teste: počisti shranjeno nastavitev za Google.
export function resetAuthRepositoryCache(): void {
  googleEnabledCache = null;
}
