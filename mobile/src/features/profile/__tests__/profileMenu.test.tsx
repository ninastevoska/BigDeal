import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { User } from '@supabase/supabase-js';

import {
  businessRegistrationRepository,
  getBusinessRegistrationErrorMessage,
} from '@/data/repositories/businessRegistrationRepository';
import { profileRepository } from '@/data/repositories/profileRepository';
import { providerRepository, type ProviderBusiness } from '@/data/repositories/providerRepository';
import { supabase } from '@/data/supabase/client';
import RegisterBusinessScreen, {
  validateBusinessRegistration,
} from '@/features/provider/screens/RegisterBusiness/RegisterBusinessScreen';
import { profileImageService } from '@/services/profileImageService';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import { MyBusinessesSection } from '../components/MyBusinessesSection';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import ProfileTabScreen from '../screens/ProfileTab/ProfileTabScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

const mockRouter = { navigate: jest.fn(), push: jest.fn() };

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    useRouter: () => mockRouter,
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
  };
});

jest.mock('@/features/notifications/NotificationProvider', () => ({
  useNotifications: () => ({ unreadCount: 0 }),
}));

jest.mock('@/data/repositories/providerTeamRepository', () => ({
  providerTeamRepository: { getReceivedInvitations: jest.fn(() => Promise.resolve([])) },
}));

jest.mock('@/data/repositories/profileRepository', () => ({
  profileRepository: {
    getMyProfile: jest.fn(),
    updateMyProfile: jest.fn(),
    getTeamSearchPreference: jest.fn(() => Promise.resolve(true)),
    updateTeamSearchPreference: jest.fn(),
  },
}));

jest.mock('@/data/repositories/providerRepository', () => ({
  providerRepository: { getMyBusinesses: jest.fn() },
}));

jest.mock('@/services/profileImageService', () => ({
  profileImageService: { getAvatar: jest.fn(), saveAvatar: jest.fn() },
}));

jest.mock('@/shared/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }));

const mockRequestLocation = jest.fn<() => Promise<{ latitude: number; longitude: number } | null>>();

jest.mock('@/shared/hooks/useUserLocation', () => ({
  useUserLocation: () => ({ loading: false, requestLocation: mockRequestLocation }),
}));

// Shranjene ponudbe imajo svoje teste v savedOffers.test.tsx.
jest.mock('@/features/profile/components/SavedOffersSection', () => ({
  SavedOffersSection: () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');
    return <Text>Seznam shranjenih ponudb</Text>;
  },
}));

type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const profiles = profileRepository as unknown as Record<string, AsyncMock>;
const businesses = providerRepository as unknown as Record<string, AsyncMock>;
const images = profileImageService as unknown as Record<string, AsyncMock>;
const mockSupabase = supabase as unknown as SupabaseMock;
const sessionHook = useAuthSession as unknown as jest.Mock<() => unknown>;

const user = {
  id: 'u1',
  email: 'nina@primer.si',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: {},
  aud: 'authenticated',
  created_at: '2026-01-01T00:00:00Z',
} as User;

function business(overrides: Partial<ProviderBusiness> = {}): ProviderBusiness {
  return {
    id: 'b1',
    name: 'Pekarna Zlato Zrno',
    logoPath: null,
    verificationStatus: 'VERIFIED',
    rejectionReason: null,
    isActive: true,
    role: 'OWNER',
    locationId: 'l1',
    locationName: 'Pekarna Center',
    permissions: {
      canManageOffers: true,
      canManageReservations: true,
      canConfirmPickups: true,
      canViewStatistics: true,
      canManageTeam: true,
      canViewAuditLogs: true,
    },
    ...overrides,
  } as ProviderBusiness;
}

const validForm = {
  name: 'Pekarna Zlato Zrno',
  legalName: 'Zlato Zrno d.o.o.',
  registrationNumber: '1234567000',
  taxNumber: 'SI12345678',
  email: 'info@zlatozrno.si',
  phone: '',
  locationName: '',
  streetAddress: 'Glavni trg 5',
  postalCode: '2000',
  city: 'Maribor',
  latitude: '46,5547',
  longitude: '15.6459',
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  profiles.getMyProfile.mockResolvedValue({
    id: 'u1',
    firstName: 'Nina',
    lastName: 'Stevoska',
    birthDate: null,
    avatarPath: null,
  });
  images.getAvatar.mockResolvedValue(null);
  businesses.getMyBusinesses.mockResolvedValue([]);
});

async function renderMenu(props: Partial<Parameters<typeof ProfileScreen>[0]> = {}) {
  await render(<ProfileScreen user={user} {...props} />);
  await screen.findByText('Nina Stevoska');
}

describe('Profil kot meni', () => {
  it('prikaže račun, meni, moja podjetja in odjavo', async () => {
    await renderMenu({ onOpenReservations: () => {} });

    expect(screen.getByText('Profil')).toBeOnTheScreen();
    expect(screen.getByText('NS')).toBeOnTheScreen();
    expect(screen.getByText('nina@primer.si')).toBeOnTheScreen();
    for (const label of ['Osebni podatki', 'Shranjene ponudbe', 'Moje rezervacije', 'Nastavitve računa']) {
      expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
    }
    expect(await screen.findByText('Moja podjetja')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Odjava' })).toBeOnTheScreen();
  });

  it('brez povezave do rezervacij vrstice ne prikaže', async () => {
    await renderMenu();

    expect(screen.queryByRole('button', { name: 'Moje rezervacije' })).toBeNull();
  });

  it('fotografija se pokaže tudi v meniju', async () => {
    images.getAvatar.mockResolvedValue('https://storage.test/u1/a.jpg');
    await renderMenu();

    expect(screen.getByLabelText('Profilna fotografija')).toBeOnTheScreen();
  });

  it('vsaka vrstica odpre svojo podstran, Nazaj pa vrne na meni', async () => {
    const press = userEvent.setup();
    const onOpenReservations = jest.fn();
    await renderMenu({ onOpenReservations });

    await press.press(screen.getByRole('button', { name: 'Osebni podatki' }));
    expect(screen.getAllByText('Osebni podatki').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Datum rojstva')).toBeOnTheScreen();
    await press.press(screen.getByRole('button', { name: 'Nazaj na profil' }));

    await press.press(screen.getByRole('button', { name: 'Shranjene ponudbe' }));
    expect(screen.getByText('Seznam shranjenih ponudb')).toBeOnTheScreen();
    await press.press(screen.getByRole('button', { name: 'Nazaj na profil' }));

    await press.press(screen.getByRole('button', { name: 'Nastavitve računa' }));
    expect(screen.getByText('E-poštni naslov')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Spremeni geslo' })).toBeOnTheScreen();
    await press.press(screen.getByRole('button', { name: 'Nazaj na profil' }));

    await press.press(screen.getByRole('button', { name: 'Moje rezervacije' }));
    expect(onOpenReservations).toHaveBeenCalled();
    expect(screen.getByText('Nina Stevoska')).toBeOnTheScreen();
  });

  it('registracija podjetja vrne na meni z obvestilom', async () => {
    const press = userEvent.setup();
    const register = jest
      .spyOn(businessRegistrationRepository, 'registerBusiness')
      .mockResolvedValue('b-new');
    const onBusinessRegistered = jest.fn();
    await renderMenu({ onBusinessRegistered });

    await press.press(await screen.findByRole('button', { name: 'Dodaj podjetje' }));
    expect(screen.getByText('Podatki o podjetju')).toBeOnTheScreen();

    await press.type(screen.getByLabelText('Ime podjetja'), 'Pekarna Zlato Zrno');
    await press.type(screen.getByLabelText('Uradni naziv'), 'Zlato Zrno d.o.o.');
    await press.type(screen.getByLabelText('Matična številka'), '1234567000');
    await press.type(screen.getByLabelText('Davčna številka'), 'SI12345678');
    await press.type(screen.getByLabelText('E-pošta podjetja'), 'info@zlatozrno.si');
    await press.type(screen.getByLabelText('Ulica in hišna številka'), 'Glavni trg 5');
    await press.type(screen.getByLabelText('Poštna številka'), '2000');
    await press.type(screen.getByLabelText('Kraj'), 'Maribor');
    await press.type(screen.getByLabelText('Zemljepisna širina'), '46.5547');
    await press.type(screen.getByLabelText('Zemljepisna dolžina'), '15.6459');
    await press.press(screen.getByRole('button', { name: 'Oddaj v preverjanje' }));

    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Pekarna Zlato Zrno', latitude: 46.5547, longitude: 15.6459 })
    );
    expect(
      await screen.findByText('Podjetje je oddano v preverjanje. Najdeš ga pod Moja podjetja.')
    ).toBeOnTheScreen();
    expect(businesses.getMyBusinesses).toHaveBeenCalledTimes(2);
    expect(onBusinessRegistered).toHaveBeenCalledWith('b-new');
  });
});

describe('Moja podjetja', () => {
  it('prikaže podjetja z vlogo in stanjem ter odpre izbrano', async () => {
    const press = userEvent.setup();
    const onOpenBusiness = jest.fn();
    businesses.getMyBusinesses.mockResolvedValue([
      business(),
      business({ id: 'b2', name: 'Kavarna Aroma', role: 'EMPLOYEE' }),
      business({ id: 'b3', name: 'Nova trgovina', verificationStatus: 'PENDING' }),
    ]);
    await render(<MyBusinessesSection onOpenBusiness={onOpenBusiness} onAddBusiness={() => {}} />);

    expect(await screen.findByText('Lastnik')).toBeOnTheScreen();
    expect(screen.getByText('Zaposleni')).toBeOnTheScreen();
    expect(screen.getByText('Lastnik · Čaka na potrditev')).toBeOnTheScreen();

    await press.press(screen.getByRole('button', { name: 'Kavarna Aroma, Zaposleni' }));
    expect(onOpenBusiness).toHaveBeenCalledWith('b2');
  });

  it('brez podjetij povabi k registraciji', async () => {
    const press = userEvent.setup();
    const onAddBusiness = jest.fn();
    await render(<MyBusinessesSection onOpenBusiness={() => {}} onAddBusiness={onAddBusiness} />);

    expect(await screen.findByText(/Registriraj podjetje/)).toBeOnTheScreen();
    await press.press(screen.getByRole('button', { name: 'Dodaj podjetje' }));
    expect(onAddBusiness).toHaveBeenCalled();
  });

  it('napaka pri nalaganju prikaže sporočilo', async () => {
    businesses.getMyBusinesses.mockRejectedValue(new Error('offline'));
    await render(<MyBusinessesSection onOpenBusiness={() => {}} onAddBusiness={() => {}} />);

    expect(await screen.findByText('Podjetij ni bilo mogoče naložiti.')).toBeOnTheScreen();
  });
});

describe('Registracija podjetja', () => {
  it('preveri obvezna polja, e-pošto, poštno številko in koordinate', () => {
    const errors = validateBusinessRegistration({
      ...validForm,
      name: '',
      legalName: 'x'.repeat(251),
      registrationNumber: ' ',
      taxNumber: '',
      email: 'ni-email',
      streetAddress: '',
      city: '',
      postalCode: '200',
      latitude: '95',
      longitude: 'abc',
    });

    expect(errors).toEqual({
      name: 'Vnesi ime podjetja.',
      legalName: 'Uradni naziv je lahko dolg največ 250 znakov.',
      registrationNumber: 'Vnesi matično številko.',
      taxNumber: 'Vnesi davčno številko.',
      email: 'Vnesi veljaven e-poštni naslov.',
      streetAddress: 'Vnesi naslov poslovalnice.',
      city: 'Vnesi kraj.',
      postalCode: 'Poštna številka ima 4 številke.',
      latitude: 'Vnesi zemljepisno širino med -90 in 90 (npr. 46.5547).',
      longitude: 'Vnesi zemljepisno dolžino med -180 in 180 (npr. 15.6459).',
    });
    expect(validateBusinessRegistration({ ...validForm, name: 'x'.repeat(151) }).name).toBe(
      'Ime je lahko dolgo največ 150 znakov.'
    );
    expect(validateBusinessRegistration(validForm)).toEqual({});
  });

  it('brez podatkov ne pošlje obrazca', async () => {
    const press = userEvent.setup();
    const register = jest.spyOn(businessRegistrationRepository, 'registerBusiness');
    await render(<RegisterBusinessScreen onRegistered={() => {}} />);

    await press.press(screen.getByRole('button', { name: 'Oddaj v preverjanje' }));

    expect(screen.getByText('Preveri označena polja.')).toBeOnTheScreen();
    expect(screen.getByText('Vnesi ime podjetja.')).toBeOnTheScreen();
    expect(register).not.toHaveBeenCalled();
  });

  it('trenutna lokacija izpolni koordinate, napaka pa prikaže namig', async () => {
    const press = userEvent.setup();
    mockRequestLocation
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ latitude: 46.55471234, longitude: 15.64591234 });
    await render(<RegisterBusinessScreen onRegistered={() => {}} />);

    await press.press(screen.getByRole('button', { name: 'Uporabi mojo trenutno lokacijo' }));
    expect(await screen.findByText(/Lokacije ni bilo mogoče pridobiti/)).toBeOnTheScreen();

    await press.press(screen.getByRole('button', { name: 'Uporabi mojo trenutno lokacijo' }));
    expect(screen.getByLabelText('Zemljepisna širina')).toHaveDisplayValue('46.554712');
    expect(screen.getByLabelText('Zemljepisna dolžina')).toHaveDisplayValue('15.645912');
  });

  it('napako strežnika prikaže v razumljivi obliki', async () => {
    const press = userEvent.setup();
    const onRegistered = jest.fn();
    jest
      .spyOn(businessRegistrationRepository, 'registerBusiness')
      .mockRejectedValue({ code: 'P0001', message: 'BUSINESS_ALREADY_REGISTERED' });
    mockRequestLocation.mockResolvedValue({ latitude: 46.5547, longitude: 15.6459 });
    await render(<RegisterBusinessScreen onRegistered={onRegistered} />);

    const fields: [string, string][] = [
      ['Ime podjetja', validForm.name],
      ['Uradni naziv', validForm.legalName],
      ['Matična številka', validForm.registrationNumber],
      ['Davčna številka', validForm.taxNumber],
      ['E-pošta podjetja', validForm.email],
      ['Ulica in hišna številka', validForm.streetAddress],
      ['Poštna številka', validForm.postalCode],
      ['Kraj', validForm.city],
    ];
    for (const [label, value] of fields) {
      await press.type(screen.getByLabelText(label), value);
    }
    await press.press(screen.getByRole('button', { name: 'Uporabi mojo trenutno lokacijo' }));
    await press.press(screen.getByRole('button', { name: 'Oddaj v preverjanje' }));

    expect(
      await screen.findByText('Podjetje s to matično ali davčno številko je že registrirano.')
    ).toBeOnTheScreen();
    expect(onRegistered).not.toHaveBeenCalled();
  });

  it('repozitorij pokliče register_business z očiščenimi podatki', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: 'b-new', error: null });

    await expect(
      businessRegistrationRepository.registerBusiness({
        ...validForm,
        name: ' Pekarna ',
        phone: '  ',
        latitude: 46.5547,
        longitude: 15.6459,
      })
    ).resolves.toBe('b-new');

    expect(mockSupabase.rpc).toHaveBeenCalledWith('register_business', {
      p_name: 'Pekarna',
      p_legal_name: 'Zlato Zrno d.o.o.',
      p_registration_number: '1234567000',
      p_tax_number: 'SI12345678',
      p_email: 'info@zlatozrno.si',
      p_location_name: 'Pekarna',
      p_street_address: 'Glavni trg 5',
      p_city: 'Maribor',
      p_postal_code: '2000',
      p_latitude: 46.5547,
      p_longitude: 15.6459,
      p_phone: undefined,
    });

    const error = { message: 'VALIDATION_ERROR' };
    mockSupabase.rpc.mockResolvedValue({ data: null, error });
    await expect(
      businessRegistrationRepository.registerBusiness({
        ...validForm,
        phone: '041 123 456',
        locationName: 'Center',
        latitude: 1,
        longitude: 1,
      })
    ).rejects.toBe(error);
    expect(mockSupabase.rpc).toHaveBeenLastCalledWith(
      'register_business',
      expect.objectContaining({ p_phone: '041 123 456', p_location_name: 'Center' })
    );
  });

  it.each([
    [{ message: 'INVALID_COORDINATES' }, 'Lokacija poslovalnice ni veljavna. Preveri koordinate.'],
    [{ message: 'VALIDATION_ERROR' }, 'Nekateri podatki niso veljavni. Preveri obrazec.'],
    [{ message: 'NOT_AUTHENTICATED' }, 'Za registracijo podjetja se prijavi.'],
    [new TypeError('Network request failed'), 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.'],
    [null, 'Podjetja ni bilo mogoče registrirati. Poskusi znova.'],
  ])('sporočilo za %p', (error, message) => {
    expect(getBusinessRegistrationErrorMessage(error)).toBe(message);
  });
});

describe('Zavihek Profil – povezave', () => {
  it('podjetje odpre ponudnikov del, rezervacije pa zavihek rezervacij', async () => {
    const press = userEvent.setup();
    sessionHook.mockReturnValue({ user, loading: false });
    businesses.getMyBusinesses.mockResolvedValue([business()]);
    await render(<ProfileTabScreen />);

    await press.press(await screen.findByRole('button', { name: 'Pekarna Zlato Zrno, Lastnik' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/provider',
      params: { businessId: 'b1' },
    });

    await press.press(screen.getByRole('button', { name: 'Moje rezervacije' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/reservations');
  });
});
