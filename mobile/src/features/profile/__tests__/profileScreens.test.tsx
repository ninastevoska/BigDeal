import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { User } from '@supabase/supabase-js';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { authRepository } from '@/data/repositories/authRepository';
import { profileRepository, type UserProfile } from '@/data/repositories/profileRepository';
import { profileImageService } from '@/services/profileImageService';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import { readImageFile } from '@/shared/utils/imageFile';

import ProfileScreen from '../screens/Profile/ProfileScreen';
import ProfileTabScreen from '../screens/ProfileTab/ProfileTabScreen';

// Sistem obvestil je v testih profila nadomeščen z mockom.
jest.mock('@/features/notifications/NotificationProvider', () => ({
  NotificationProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),

  useNotifications: () => ({
    unreadCount: 0,
    revision: 0,
    refresh: jest.fn(),
  }),
}));

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

jest.mock('@/data/repositories/authRepository', () => {
  const actual = jest.requireActual('@/data/repositories/authRepository') as Record<string, unknown>;

  return {
    ...actual,
    authRepository: {
      signOut: jest.fn(),
      changePassword: jest.fn(),
      requestEmailChange: jest.fn(),
      verifyEmailChange: jest.fn(),
      isGoogleEnabled: jest.fn(() => Promise.resolve(false)),
    },
  };
});

jest.mock('expo-router', () => {
  const actual = jest.requireActual('expo-router') as Record<string, unknown>;

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    ...actual,
    useFocusEffect: (effect: () => void | (() => void)) =>
      React.useEffect(effect, [effect]),
  };
});

jest.mock('@/data/repositories/providerTeamRepository', () => {
  const actual = jest.requireActual(
    '@/data/repositories/providerTeamRepository'
  ) as Record<string, unknown>;

  return {
    ...actual,
    providerTeamRepository: {
      getReceivedInvitations: jest.fn(() => Promise.resolve([])),
    },
  };
});

jest.mock('@/data/repositories/profileRepository', () => ({
  profileRepository: {
    getMyProfile: jest.fn(),
    updateMyProfile: jest.fn(),
    getTeamSearchPreference: jest.fn(() => Promise.resolve(false)),
    updateTeamSearchPreference: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('@/services/profileImageService', () => ({
  profileImageService: { getAvatar: jest.fn(), saveAvatar: jest.fn() },
}));

jest.mock('@/shared/utils/imageFile', () => ({ readImageFile: jest.fn() }));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

jest.mock('@/shared/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }));

// Moja podjetja imajo svoje teste v profileMenu.test.tsx.
jest.mock('@/features/profile/components/MyBusinessesSection', () => ({
  MyBusinessesSection: () => null,
}));

// Shranjene ponudbe imajo svoje teste v savedOffers.test.tsx.
jest.mock('@/features/profile/components/SavedOffersSection', () => ({
  SavedOffersSection: () => null,
}));

type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const auth = authRepository as unknown as Record<string, AsyncMock>;
const profiles = profileRepository as unknown as Record<string, AsyncMock>;
const images = profileImageService as unknown as Record<string, AsyncMock>;
const picker = ImagePicker as unknown as Record<string, AsyncMock>;
const readImage = readImageFile as unknown as AsyncMock;
const sessionHook = useAuthSession as unknown as jest.Mock<() => unknown>;

const profile: UserProfile = {
  id: 'u1',
  firstName: 'Ana',
  lastName: 'Novak',
  birthDate: '1998-03-04',
  avatarPath: null,
};

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u1',
    email: 'kupec@bigdeal.test',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  } as User;
}

beforeEach(() => {
  jest.clearAllMocks();
  profiles.getMyProfile.mockResolvedValue(profile);
  images.getAvatar.mockResolvedValue(null);
});

async function renderProfile(user = makeUser()) {
  await render(<ProfileScreen user={user} />);
  await screen.findByText('Ana Novak');
}

// Profil je meni, zato obrazce odpremo z vrstico v meniju.
async function openPage(label: string) {
  await userEvent.setup().press(screen.getByRole('button', { name: label }));
  await screen.findByRole('button', { name: 'Nazaj na profil' });
}

async function renderPersonal(user = makeUser()) {
  await renderProfile(user);
  await openPage('Osebni podatki');
}

async function renderSettings(user = makeUser()) {
  await renderProfile(user);
  await openPage('Nastavitve računa');
}

describe('Zavihek Profil', () => {
  it('med preverjanjem prijave prikaže nalaganje', async () => {
    sessionHook.mockReturnValue({ user: null, loading: true });
    await render(<ProfileTabScreen />);

    expect(screen.getByText('Preverjanje prijave ...')).toBeOnTheScreen();
  });

  it('gostu prikaže prijavo in registracijo', async () => {
    sessionHook.mockReturnValue({ user: null, loading: false });
    await render(<ProfileTabScreen />);

    expect(screen.getByText('Dobrodošel v BigDeal')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Registracija' })).toBeOnTheScreen();
  });

  it('prijavljenemu uporabniku prikaže profil', async () => {
    sessionHook.mockReturnValue({ user: makeUser(), loading: false });
    await render(<ProfileTabScreen />);

    expect(await screen.findByText('Ana Novak')).toBeOnTheScreen();
    expect(screen.getByText('kupec@bigdeal.test')).toBeOnTheScreen();
  });
});

describe('Osebni podatki', () => {
  it('prikaže shranjene podatke', async () => {
    await renderPersonal();

    expect(screen.getByLabelText('Ime')).toHaveDisplayValue('Ana');
    expect(screen.getByLabelText('Priimek')).toHaveDisplayValue('Novak');
    expect(screen.getByLabelText('Datum rojstva')).toHaveDisplayValue('04. 03. 1998');
  });

  it('shrani ime, priimek in datum rojstva', async () => {
    const user = userEvent.setup();
    profiles.updateMyProfile.mockResolvedValue({ ...profile, firstName: 'Anja', birthDate: '1999-12-01' });
    await renderPersonal();

    await user.clear(screen.getByLabelText('Ime'));
    await user.type(screen.getByLabelText('Ime'), 'Anja');
    await user.clear(screen.getByLabelText('Datum rojstva'));
    await user.type(screen.getByLabelText('Datum rojstva'), '1.12.1999');
    await user.press(screen.getByRole('button', { name: 'Shrani podatke' }));

    expect(profiles.updateMyProfile).toHaveBeenCalledWith({
      firstName: 'Anja',
      lastName: 'Novak',
      birthDate: '1999-12-01',
    });
    expect(await screen.findByText('Osebni podatki so shranjeni.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Datum rojstva')).toHaveDisplayValue('01. 12. 1999');

    // Novo ime je vidno tudi v meniju profila.
    await user.press(screen.getByRole('button', { name: 'Nazaj na profil' }));
    expect(screen.getByText('Anja Novak')).toBeOnTheScreen();
  });

  it('prazen datum rojstva odstrani datum', async () => {
    const user = userEvent.setup();
    profiles.updateMyProfile.mockResolvedValue({ ...profile, birthDate: null });
    await renderPersonal();

    await user.clear(screen.getByLabelText('Datum rojstva'));
    await user.press(screen.getByRole('button', { name: 'Shrani podatke' }));

    expect(profiles.updateMyProfile).toHaveBeenCalledWith({
      firstName: 'Ana',
      lastName: 'Novak',
      birthDate: null,
    });
  });

  it('zavrne neveljavne podatke brez klica baze', async () => {
    const user = userEvent.setup();
    await renderPersonal();

    await user.clear(screen.getByLabelText('Ime'));
    await user.clear(screen.getByLabelText('Datum rojstva'));
    await user.type(screen.getByLabelText('Datum rojstva'), '31. 2. 2000');
    await user.press(screen.getByRole('button', { name: 'Shrani podatke' }));

    expect(screen.getByText('Ime je obvezno.')).toBeOnTheScreen();
    expect(screen.getByText('Ta datum ne obstaja.')).toBeOnTheScreen();
    expect(profiles.updateMyProfile).not.toHaveBeenCalled();
  });

  it('prikaže napako iz baze', async () => {
    const user = userEvent.setup();
    profiles.updateMyProfile.mockRejectedValue({ code: 'P0001', message: 'INVALID_BIRTH_DATE' });
    await renderPersonal();

    await user.press(screen.getByRole('button', { name: 'Shrani podatke' }));

    expect(await screen.findByText('Datum rojstva ne more biti v prihodnosti.')).toBeOnTheScreen();
  });
});

describe('Profilna fotografija', () => {
  const asset = { uri: 'file:///avatar.jpg', mimeType: 'image/jpeg', width: 10, height: 10 };
  const image = { data: new ArrayBuffer(8), mimeType: 'image/jpeg' };

  it('brez fotografije prikaže začetnici in jo doda iz galerije', async () => {
    const user = userEvent.setup();
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    readImage.mockResolvedValue(image);
    images.saveAvatar.mockResolvedValue({ cleanupPending: false });
    await renderPersonal();

    expect(screen.getByText('AN')).toBeOnTheScreen();

    images.getAvatar.mockResolvedValue('https://storage.test/u1/a.jpg');
    await user.press(screen.getByRole('button', { name: 'Dodaj fotografijo' }));

    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] })
    );
    expect(readImage).toHaveBeenCalledWith(asset, 2 * 1024 * 1024);
    expect(images.saveAvatar).toHaveBeenCalledWith(image);
    expect(await screen.findByLabelText('Profilna fotografija')).toBeOnTheScreen();
  });

  it('preklic izbire ne spremeni fotografije', async () => {
    const user = userEvent.setup();
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });
    await renderPersonal();

    await user.press(screen.getByRole('button', { name: 'Dodaj fotografijo' }));

    expect(images.saveAvatar).not.toHaveBeenCalled();
  });

  it.each([
    ['IMAGE_TOO_LARGE', 'Fotografija je prevelika. Največja velikost je 2 MB.'],
    ['IMAGE_TYPE_NOT_SUPPORTED', 'Izberi fotografijo v formatu JPG, PNG ali WebP.'],
    ['IMAGE_EMPTY', 'Izbrana fotografija je prazna.'],
    ['UPLOAD_FAILED', 'Fotografije ni bilo mogoče shraniti. Poskusi znova.'],
  ])('napaka %s prikaže sporočilo', async (code, message) => {
    const user = userEvent.setup();
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    readImage.mockRejectedValue(new Error(code));
    await renderPersonal();

    await user.press(screen.getByRole('button', { name: 'Dodaj fotografijo' }));

    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  it('fotografira s kamero, ko je dostop dovoljen', async () => {
    const user = userEvent.setup();
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: false });
    await renderPersonal();

    await user.press(screen.getByRole('button', { name: 'Fotografiraj' }));
    expect(await screen.findByText('Za fotografiranje dovoli dostop do kamere.')).toBeOnTheScreen();

    picker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: true });
    picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    readImage.mockResolvedValue(image);
    images.saveAvatar.mockResolvedValue({ cleanupPending: false });

    await user.press(screen.getByRole('button', { name: 'Fotografiraj' }));

    expect(picker.launchCameraAsync).toHaveBeenCalled();
    expect(images.saveAvatar).toHaveBeenCalledWith(image);
  });

  it('na spletu ni gumba za kamero', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await renderPersonal();

    expect(screen.queryByRole('button', { name: 'Fotografiraj' })).toBeNull();
    jest.restoreAllMocks();
  });

  it('odstrani obstoječo fotografijo', async () => {
    const user = userEvent.setup();
    images.getAvatar.mockResolvedValue('https://storage.test/u1/a.jpg');
    images.saveAvatar.mockResolvedValueOnce({ cleanupPending: false });
    await renderPersonal();

    expect(screen.getByLabelText('Profilna fotografija')).toBeOnTheScreen();

    images.getAvatar.mockResolvedValue(null);
    await user.press(screen.getByRole('button', { name: 'Odstrani' }));

    expect(images.saveAvatar).toHaveBeenCalledWith(null);
    expect(await screen.findByText('AN')).toBeOnTheScreen();
  });

  it('napaka pri odstranitvi in pri ponovnem nalaganju fotografije', async () => {
    const user = userEvent.setup();
    images.getAvatar.mockResolvedValue('https://storage.test/u1/a.jpg');
    images.saveAvatar.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({ cleanupPending: false });
    await renderPersonal();

    await user.press(screen.getByRole('button', { name: 'Odstrani' }));
    expect(await screen.findByText('Fotografije ni bilo mogoče odstraniti. Poskusi znova.')).toBeOnTheScreen();

    images.getAvatar.mockRejectedValue(new Error('storage'));
    await user.press(screen.getByRole('button', { name: 'Odstrani' }));
    expect(await screen.findByText('AN')).toBeOnTheScreen();
  });
});

describe('E-poštni naslov', () => {
  it('zahteva trenutno geslo in potrdi nov naslov s kodo', async () => {
    const user = userEvent.setup();
    auth.requestEmailChange.mockResolvedValue(undefined);
    auth.verifyEmailChange.mockResolvedValue(undefined);
    await renderSettings();

    expect(screen.getByText('Trenutni naslov: kupec@bigdeal.test')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo na nov naslov' }));
    expect(screen.getByText('Vnesi e-poštni naslov.')).toBeOnTheScreen();
    expect(screen.getAllByText('Vnesi trenutno geslo.')).toHaveLength(1);

    await user.type(screen.getByLabelText('Nov e-poštni naslov'), 'nova@primer.si');
    await user.type(screen.getByLabelText('Trenutno geslo za spremembo e-pošte'), 'BigDeal123!');
    await user.press(screen.getByRole('button', { name: 'Pošlji kodo na nov naslov' }));

    expect(auth.requestEmailChange).toHaveBeenCalledWith({
      currentEmail: 'kupec@bigdeal.test',
      newEmail: 'nova@primer.si',
      currentPassword: 'BigDeal123!',
    });
    expect(await screen.findByText('Na nova@primer.si smo poslali 6-mestno kodo.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Potrdi nov naslov' }));
    expect(screen.getByText('Vnesi kodo iz e-pošte.')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Koda za nov naslov'), '123456');
    await user.press(screen.getByRole('button', { name: 'Potrdi nov naslov' }));

    expect(auth.verifyEmailChange).toHaveBeenCalledWith('nova@primer.si', '123456');
    expect(await screen.findByText('E-poštni naslov je spremenjen.')).toBeOnTheScreen();
  });

  it('prikaže napake pri zahtevi in potrditvi', async () => {
    const user = userEvent.setup();
    auth.requestEmailChange
      .mockRejectedValueOnce({ code: 'WRONG_CURRENT_PASSWORD' })
      .mockResolvedValueOnce(undefined);
    auth.verifyEmailChange.mockRejectedValue({ code: 'otp_expired' });
    await renderSettings();

    await user.type(screen.getByLabelText('Nov e-poštni naslov'), 'nova@primer.si');
    await user.type(screen.getByLabelText('Trenutno geslo za spremembo e-pošte'), 'napacno');
    await user.press(screen.getByRole('button', { name: 'Pošlji kodo na nov naslov' }));
    expect(await screen.findByText('Trenutno geslo ni pravilno.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pošlji kodo na nov naslov' }));
    await user.type(await screen.findByLabelText('Koda za nov naslov'), '000000');
    await user.press(screen.getByRole('button', { name: 'Potrdi nov naslov' }));
    expect(await screen.findByText('Koda je napačna ali je potekla. Zahtevaj novo kodo.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Prekliči' }));
    expect(screen.getByLabelText('Nov e-poštni naslov')).toHaveDisplayValue('');
  });

  it('nadaljuje spremembo, ki že čaka na potrditev', async () => {
    await renderSettings(makeUser({ new_email: 'cakam@primer.si' }));

    expect(
      screen.getByText('Sprememba na cakam@primer.si čaka na potrditev s kodo iz e-pošte.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Koda za nov naslov')).toBeOnTheScreen();
  });
});

describe('Geslo', () => {
  it('spremeni geslo po preverjanju trenutnega', async () => {
    const user = userEvent.setup();
    auth.changePassword.mockResolvedValue(undefined);
    await renderSettings();

    await user.type(screen.getByLabelText('Trenutno geslo'), 'BigDeal123!');
    await user.type(screen.getByLabelText('Novo geslo'), 'NovoGeslo1');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'NovoGeslo1');
    await user.press(screen.getByRole('button', { name: 'Spremeni geslo' }));

    expect(auth.changePassword).toHaveBeenCalledWith('kupec@bigdeal.test', 'BigDeal123!', 'NovoGeslo1');
    expect(await screen.findByText('Geslo je spremenjeno.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Trenutno geslo')).toHaveDisplayValue('');
  });

  it('preveri gesla pred spremembo', async () => {
    const user = userEvent.setup();
    await renderSettings();

    await user.press(screen.getByRole('button', { name: 'Spremeni geslo' }));
    expect(screen.getAllByText('Vnesi trenutno geslo.').length).toBeGreaterThan(0);
    expect(screen.getByText('Vnesi geslo.')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Trenutno geslo'), 'Enako123');
    await user.type(screen.getByLabelText('Novo geslo'), 'Enako123');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'Enako123');
    await user.press(screen.getByRole('button', { name: 'Spremeni geslo' }));

    expect(screen.getByText('Novo geslo mora biti drugačno od trenutnega.')).toBeOnTheScreen();
    expect(auth.changePassword).not.toHaveBeenCalled();
  });

  it('napačno trenutno geslo prikaže napako', async () => {
    const user = userEvent.setup();
    auth.changePassword.mockRejectedValue({ code: 'WRONG_CURRENT_PASSWORD' });
    await renderSettings();

    await user.type(screen.getByLabelText('Trenutno geslo'), 'napacno1');
    await user.type(screen.getByLabelText('Novo geslo'), 'NovoGeslo1');
    await user.type(screen.getByLabelText('Ponovi novo geslo'), 'NovoGeslo1');
    await user.press(screen.getByRole('button', { name: 'Spremeni geslo' }));

    expect(await screen.findByText('Trenutno geslo ni pravilno.')).toBeOnTheScreen();
  });

  it('uporabnik z Googlom nima spremembe gesla in e-pošto spremeni brez gesla', async () => {
    const user = userEvent.setup();
    auth.requestEmailChange.mockResolvedValue(undefined);
    await renderProfile(
      makeUser({
        email: 'ana@gmail.com',
        app_metadata: { provider: 'google', providers: ['google'] },
      })
    );

    expect(screen.getByText('Prijava z Google računom')).toBeOnTheScreen();
    await openPage('Nastavitve računa');

    expect(screen.queryByRole('button', { name: 'Spremeni geslo' })).toBeNull();
    expect(screen.getByText(/Prijavljaš se z Google računom/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Trenutno geslo za spremembo e-pošte')).toBeNull();

    await user.type(screen.getByLabelText('Nov e-poštni naslov'), 'nova@primer.si');
    await user.press(screen.getByRole('button', { name: 'Pošlji kodo na nov naslov' }));

    expect(auth.requestEmailChange).toHaveBeenCalledWith({
      currentEmail: 'ana@gmail.com',
      newEmail: 'nova@primer.si',
      currentPassword: undefined,
    });
  });
});

describe('Odjava in napake pri nalaganju', () => {
  it('odjavi uporabnika in prikaže napako, če odjava ne uspe', async () => {
    const user = userEvent.setup();
    auth.signOut.mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValueOnce(undefined);
    await renderProfile();

    await user.press(screen.getByRole('button', { name: 'Odjava' }));
    expect(
      await screen.findByText('Povezava s strežnikom ni uspela. Preveri internetno povezavo.')
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Odjava' }));
    expect(auth.signOut).toHaveBeenCalledTimes(2);
  });

  it('ob napaki pri nalaganju omogoči ponovni poskus in odjavo', async () => {
    const user = userEvent.setup();
    profiles.getMyProfile.mockRejectedValueOnce({ code: 'PROFILE_NOT_FOUND' });
    auth.signOut.mockResolvedValue(undefined);
    await render(<ProfileScreen user={makeUser()} />);

    expect(await screen.findByText('Profil ni na voljo')).toBeOnTheScreen();
    expect(screen.getByText('Profila ni bilo mogoče najti. Prijavi se znova.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Odjava' }));
    expect(auth.signOut).toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'Poskusi znova' }));
    expect(await screen.findByText('Ana Novak')).toBeOnTheScreen();
  });

  it('profil brez imena prikaže nadomestno besedilo in začetnico e-pošte', async () => {
    profiles.getMyProfile.mockResolvedValue({ ...profile, firstName: '', lastName: '' });
    await render(<ProfileScreen user={makeUser()} />);

    expect(await screen.findByText('Brez imena')).toBeOnTheScreen();
    expect(screen.getByText('K')).toBeOnTheScreen();
  });
});
