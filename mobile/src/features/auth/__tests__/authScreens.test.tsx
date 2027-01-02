import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, renderHook, screen, userEvent, waitFor } from '@testing-library/react-native';
import { act } from 'react';

import { authRepository } from '@/data/repositories/authRepository';
import { supabase } from '@/data/supabase/client';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import AuthScreen from '../screens/Auth/AuthScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

jest.mock('@/data/repositories/authRepository', () => ({
  authRepository: {
    signIn: jest.fn(),
    signUp: jest.fn(),
    verifySignUp: jest.fn(),
    resendSignUpCode: jest.fn(),
    requestPasswordReset: jest.fn(),
    verifyRecoveryCode: jest.fn(),
    setNewPassword: jest.fn(),
    isGoogleEnabled: jest.fn(),
    signInWithGoogle: jest.fn(),
  },
}));

type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const repo = authRepository as unknown as Record<keyof typeof authRepository, AsyncMock>;
const mockSupabase = supabase as unknown as SupabaseMock;

beforeEach(() => {
  jest.clearAllMocks();
  repo.isGoogleEnabled.mockResolvedValue(false);
});

async function renderAuth(props: Parameters<typeof AuthScreen>[0] = {}) {
  await render(<AuthScreen {...props} />);
}

describe('Prijava', () => {
  it('preveri obvezna polja pred prijavo', async () => {
    const user = userEvent.setup();
    await renderAuth();

    await user.press(screen.getByRole('button', { name: 'Prijava' }));

    expect(screen.getByText('Vnesi e-poštni naslov.')).toBeOnTheScreen();
    expect(screen.getByText('Vnesi geslo.')).toBeOnTheScreen();
    expect(repo.signIn).not.toHaveBeenCalled();
  });

  it('prijavi uporabnika z e-pošto in geslom', async () => {
    const user = userEvent.setup();
    repo.signIn.mockResolvedValue(undefined);
    await renderAuth();

    await user.type(screen.getByLabelText('E-poštni naslov'), 'kupec@bigdeal.test');
    await user.type(screen.getByLabelText('Geslo'), 'BigDeal123!');
    await user.press(screen.getByRole('button', { name: 'Prijava' }));

    expect(repo.signIn).toHaveBeenCalledWith('kupec@bigdeal.test', 'BigDeal123!');
  });

  it('napačni podatki prikažejo obvestilo', async () => {
    const user = userEvent.setup();
    repo.signIn.mockRejectedValue({ code: 'invalid_credentials', message: '' });
    await renderAuth();

    await user.type(screen.getByLabelText('E-poštni naslov'), 'kupec@bigdeal.test');
    await user.type(screen.getByLabelText('Geslo'), 'napacno');
    await user.press(screen.getByRole('button', { name: 'Prijava' }));

    expect(await screen.findByText('Napačen e-poštni naslov ali geslo.')).toBeOnTheScreen();
  });

  it('nepotrjen račun odpre vnos kode', async () => {
    const user = userEvent.setup();
    repo.signIn.mockRejectedValue({ code: 'email_not_confirmed', message: '' });
    await renderAuth();

    await user.type(screen.getByLabelText('E-poštni naslov'), 'nova@primer.si');
    await user.type(screen.getByLabelText('Geslo'), 'Geslo123');
    await user.press(screen.getByRole('button', { name: 'Prijava' }));

    expect(await screen.findByText('Potrdi e-poštni naslov')).toBeOnTheScreen();
    expect(screen.getByText(/Na naslov nova@primer.si smo poslali 6-mestno kodo/)).toBeOnTheScreen();
  });

  it('gumb za Google je skrit, ko Google ni vklopljen', async () => {
    await renderAuth();

    await waitFor(() => expect(repo.isGoogleEnabled).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Nadaljuj z Google računom' })).toBeNull();
  });

  it('prijava z Googlom in prikaz napake', async () => {
    const user = userEvent.setup();
    repo.isGoogleEnabled.mockResolvedValue(true);
    repo.signInWithGoogle.mockResolvedValueOnce('signed_in').mockRejectedValueOnce({ code: 'provider_disabled' });
    await renderAuth();

    const google = await screen.findByRole('button', { name: 'Nadaljuj z Google računom' });
    await user.press(google);
    expect(repo.signInWithGoogle).toHaveBeenCalledTimes(1);

    await user.press(google);
    expect(await screen.findByText('Prijava z Google računom ni vklopljena.')).toBeOnTheScreen();
  });
});

describe('Registracija', () => {
  async function openSignUp() {
    const user = userEvent.setup();
    await renderAuth();
    await user.press(screen.getByRole('tab', { name: 'Registracija' }));
    return user;
  }

  async function fillSignUp(user: ReturnType<typeof userEvent.setup>, password = 'Geslo123') {
    await user.type(screen.getByLabelText('Ime'), 'Nina');
    await user.type(screen.getByLabelText('Priimek'), 'Kranjc');
    await user.type(screen.getByLabelText('E-poštni naslov'), 'nina@primer.si');
    await user.type(screen.getByLabelText('Geslo'), password);
    await user.type(screen.getByLabelText('Ponovi geslo'), password);
  }

  it('preveri vse podatke pred registracijo', async () => {
    const user = await openSignUp();

    expect(screen.getAllByText('Ustvari račun')).toHaveLength(2);
    await user.type(screen.getByLabelText('Geslo'), 'kratko');
    await user.type(screen.getByLabelText('Ponovi geslo'), 'drugo');
    await user.press(screen.getByRole('button', { name: 'Ustvari račun' }));

    expect(screen.getByText('Ime je obvezno.')).toBeOnTheScreen();
    expect(screen.getByText('Priimek je obvezno.')).toBeOnTheScreen();
    expect(screen.getByText('Vnesi e-poštni naslov.')).toBeOnTheScreen();
    expect(screen.getByText('Geslo mora imeti vsaj 8 znakov.')).toBeOnTheScreen();
    expect(screen.getByText('Gesli se ne ujemata.')).toBeOnTheScreen();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('ustvari račun in odpre vnos kode', async () => {
    repo.signUp.mockResolvedValue({ needsConfirmation: true });
    const user = await openSignUp();

    await fillSignUp(user);
    await user.press(screen.getByRole('button', { name: 'Ustvari račun' }));

    expect(repo.signUp).toHaveBeenCalledWith({
      email: 'nina@primer.si',
      password: 'Geslo123',
      firstName: 'Nina',
      lastName: 'Kranjc',
      wantsBusiness: false,
    });
    expect(await screen.findByText('Potrdi e-poštni naslov')).toBeOnTheScreen();
  });

  it('izbira »Želim postati ponudnik« se pošlje ob registraciji', async () => {
    repo.signUp.mockResolvedValue({ needsConfirmation: true });
    const user = await openSignUp();

    await fillSignUp(user);
    await fireEvent(screen.getByLabelText('Želim postati ponudnik'), 'valueChange', true);
    await user.press(screen.getByRole('button', { name: 'Ustvari račun' }));

    expect(repo.signUp).toHaveBeenCalledWith(expect.objectContaining({ wantsBusiness: true }));
  });

  it('brez potrditve ostane na obrazcu, prijavo prevzame profil', async () => {
    repo.signUp.mockResolvedValue({ needsConfirmation: false });
    const user = await openSignUp();

    await fillSignUp(user);
    await user.press(screen.getByRole('button', { name: 'Ustvari račun' }));

    expect(repo.signUp).toHaveBeenCalled();
    expect(screen.queryByText('Potrdi e-poštni naslov')).toBeNull();
  });

  it('obstoječ račun zavrne', async () => {
    repo.signUp.mockRejectedValue({ code: 'user_already_exists' });
    const user = await openSignUp();

    await fillSignUp(user);
    await user.press(screen.getByRole('button', { name: 'Ustvari račun' }));

    expect(
      await screen.findByText('Račun s tem e-poštnim naslovom že obstaja. Prijavi se.')
    ).toBeOnTheScreen();
  });
});

describe('Potrditev računa', () => {
  async function openConfirmation() {
    const user = userEvent.setup();
    repo.signIn.mockRejectedValue({ code: 'email_not_confirmed' });
    await renderAuth();
    await user.type(screen.getByLabelText('E-poštni naslov'), 'nova@primer.si');
    await user.type(screen.getByLabelText('Geslo'), 'Geslo123');
    await user.press(screen.getByRole('button', { name: 'Prijava' }));
    await screen.findByText('Potrdi e-poštni naslov');
    return user;
  }

  it('preveri kodo in potrdi račun', async () => {
    repo.verifySignUp.mockResolvedValue(undefined);
    const user = await openConfirmation();

    await user.press(screen.getByRole('button', { name: 'Potrdi račun' }));
    expect(screen.getByText('Vnesi kodo iz e-pošte.')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Koda iz e-pošte'), '123456');
    await user.press(screen.getByRole('button', { name: 'Potrdi račun' }));

    expect(repo.verifySignUp).toHaveBeenCalledWith('nova@primer.si', '123456');
  });

  it('napačna koda prikaže napako', async () => {
    repo.verifySignUp.mockRejectedValue({ code: 'otp_expired' });
    const user = await openConfirmation();

    await user.type(screen.getByLabelText('Koda iz e-pošte'), '000000');
    await user.press(screen.getByRole('button', { name: 'Potrdi račun' }));

    expect(await screen.findByText('Koda je napačna ali je potekla. Zahtevaj novo kodo.')).toBeOnTheScreen();
  });

  it('pošlje novo kodo in javi napako pri pošiljanju', async () => {
    repo.resendSignUpCode.mockResolvedValueOnce(undefined).mockRejectedValueOnce({
      code: 'over_email_send_rate_limit',
    });
    const user = await openConfirmation();

    await user.press(screen.getByRole('button', { name: 'Pošlji novo kodo' }));
    expect(await screen.findByText('Poslali smo novo kodo.')).toBeOnTheScreen();
    expect(repo.resendSignUpCode).toHaveBeenCalledWith('nova@primer.si');

    await user.press(screen.getByRole('button', { name: 'Pošlji novo kodo' }));
    expect(
      await screen.findByText('Poslali smo že preveč sporočil. Poskusi znova čez nekaj minut.')
    ).toBeOnTheScreen();
  });

  it('nazaj na prijavo ohrani e-poštni naslov', async () => {
    const user = await openConfirmation();

    await user.press(screen.getByRole('button', { name: '‹ Nazaj na prijavo' }));

    expect(screen.getByLabelText('E-poštni naslov')).toHaveDisplayValue('nova@primer.si');
  });
});

describe('Pozabljeno geslo', () => {
  async function openReset(onResetFlowChange = jest.fn()) {
    const user = userEvent.setup();
    await renderAuth({ onResetFlowChange });
    await user.type(screen.getByLabelText('E-poštni naslov'), 'kupec@bigdeal.test');
    await user.press(screen.getByRole('button', { name: 'Pozabljeno geslo?' }));
    return user;
  }

  it('pošlje kodo, nastavi novo geslo in počaka z odprtjem profila', async () => {
    const onResetFlowChange = jest.fn();
    repo.requestPasswordReset.mockResolvedValue(undefined);
    repo.verifyRecoveryCode.mockResolvedValue(undefined);
    repo.setNewPassword.mockResolvedValue(undefined);
    const user = await openReset(onResetFlowChange);

    expect(screen.getByText('Ponastavitev gesla')).toBeOnTheScreen();
    expect(screen.getByLabelText('E-poštni naslov')).toHaveDisplayValue('kupec@bigdeal.test');

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    expect(repo.requestPasswordReset).toHaveBeenCalledWith('kupec@bigdeal.test');
    expect(
      await screen.findByText('Če račun z naslovom kupec@bigdeal.test obstaja, smo nanj poslali kodo.')
    ).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Koda iz e-pošte'), '654321');
    await user.type(screen.getByLabelText('Novo geslo'), 'NovoGeslo1');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'NovoGeslo1');
    await user.press(screen.getByRole('button', { name: 'Nastavi novo geslo' }));

    expect(onResetFlowChange).toHaveBeenCalledWith(true);
    expect(repo.verifyRecoveryCode).toHaveBeenCalledWith('kupec@bigdeal.test', '654321');
    expect(repo.setNewPassword).toHaveBeenCalledWith('NovoGeslo1');
    expect(
      await screen.findByText('Geslo je spremenjeno. Prijavljen si z novim geslom.')
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Na moj profil' }));
    expect(onResetFlowChange).toHaveBeenLastCalledWith(false);
  });

  it('preveri e-pošto, kodo in gesli', async () => {
    repo.requestPasswordReset.mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderAuth();
    await user.press(screen.getByRole('button', { name: 'Pozabljeno geslo?' }));

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    expect(screen.getByText('Vnesi e-poštni naslov.')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('E-poštni naslov'), 'kupec@bigdeal.test');
    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    await screen.findByLabelText('Koda iz e-pošte');

    await user.press(screen.getByRole('button', { name: 'Nastavi novo geslo' }));
    expect(screen.getByText('Vnesi kodo iz e-pošte.')).toBeOnTheScreen();
    expect(screen.getByText('Vnesi geslo.')).toBeOnTheScreen();
    expect(screen.getByText('Ponovi geslo.')).toBeOnTheScreen();
    expect(repo.verifyRecoveryCode).not.toHaveBeenCalled();
  });

  it('napačna koda sprosti zaslon in prikaže napako', async () => {
    const onResetFlowChange = jest.fn();
    repo.requestPasswordReset.mockResolvedValue(undefined);
    repo.verifyRecoveryCode.mockRejectedValue({ code: 'otp_expired' });
    const user = await openReset(onResetFlowChange);

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    await user.type(await screen.findByLabelText('Koda iz e-pošte'), '111111');
    await user.type(screen.getByLabelText('Novo geslo'), 'NovoGeslo1');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'NovoGeslo1');
    await user.press(screen.getByRole('button', { name: 'Nastavi novo geslo' }));

    expect(await screen.findByText('Koda je napačna ali je potekla. Zahtevaj novo kodo.')).toBeOnTheScreen();
    expect(onResetFlowChange).toHaveBeenLastCalledWith(false);
    expect(repo.setNewPassword).not.toHaveBeenCalled();
  });

  it('če geslo ni sprejeto, ponovni poskus ne preverja kode znova', async () => {
    const onResetFlowChange = jest.fn();
    repo.requestPasswordReset.mockResolvedValue(undefined);
    repo.verifyRecoveryCode.mockResolvedValue(undefined);
    repo.setNewPassword
      .mockRejectedValueOnce({ code: 'weak_password' })
      .mockResolvedValueOnce(undefined);
    const user = await openReset(onResetFlowChange);

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    await user.type(await screen.findByLabelText('Koda iz e-pošte'), '222222');
    await user.type(screen.getByLabelText('Novo geslo'), 'Geslo1234');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'Geslo1234');
    await user.press(screen.getByRole('button', { name: 'Nastavi novo geslo' }));

    expect(
      await screen.findByText('Geslo je prešibko. Uporabi vsaj 8 znakov s črkami in številkami.')
    ).toBeOnTheScreen();
    expect(onResetFlowChange).not.toHaveBeenCalledWith(false);
    expect(screen.queryByLabelText('Koda iz e-pošte')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Nastavi novo geslo' }));

    expect(repo.verifyRecoveryCode).toHaveBeenCalledTimes(1);
    expect(repo.setNewPassword).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Geslo je spremenjeno. Prijavljen si z novim geslom.')).toBeOnTheScreen();
  });

  it('napaka pri pošiljanju kode in vrnitev na prijavo', async () => {
    const onResetFlowChange = jest.fn();
    repo.requestPasswordReset
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined);
    const user = await openReset(onResetFlowChange);

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    expect(
      await screen.findByText('Povezava s strežnikom ni uspela. Preveri internetno povezavo.')
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo' }));
    await user.press(await screen.findByRole('button', { name: 'Pošlji novo kodo' }));
    expect(repo.requestPasswordReset).toHaveBeenCalledTimes(3);

    await user.press(screen.getByRole('button', { name: '‹ Nazaj na prijavo' }));
    expect(screen.getByRole('button', { name: 'Prijava' })).toBeOnTheScreen();
    expect(onResetFlowChange).toHaveBeenLastCalledWith(false);
  });
});

describe('useAuthSession', () => {
  it('vrne sejo in se odzove na prijavo ter odjavo', async () => {
    let listener: (event: string, session: unknown) => void = () => {};
    const unsubscribe = jest.fn();
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    mockSupabase.auth.onAuthStateChange.mockImplementation(((callback: typeof listener) => {
      listener = callback;
      return { data: { subscription: { unsubscribe } } };
    }) as never);

    const { result, unmount } = await renderHook(() => useAuthSession());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();

    await act(async () => {
      listener('SIGNED_IN', { user: { id: 'u1' } });
    });
    expect(result.current.user).toEqual({ id: 'u1' });

    await act(async () => {
      listener('SIGNED_OUT', null);
    });
    expect(result.current.session).toBeNull();

    await unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('napaka pri branju seje pomeni gosta', async () => {
    mockSupabase.auth.getSession.mockRejectedValue(new Error('storage'));
    mockSupabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });

    const { result } = await renderHook(() => useAuthSession());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.session).toBeNull();
  });
});
