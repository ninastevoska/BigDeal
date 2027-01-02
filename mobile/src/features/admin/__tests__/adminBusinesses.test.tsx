import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { User } from '@supabase/supabase-js';

import {
  adminRepository,
  getAdminErrorMessage,
  type AdminBusiness,
} from '@/data/repositories/adminRepository';
import { profileRepository } from '@/data/repositories/profileRepository';
import { supabase } from '@/data/supabase/client';
import ProfileScreen from '@/features/profile/screens/Profile/ProfileScreen';
import { profileImageService } from '@/services/profileImageService';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import AdminBusinessesScreen from '../screens/AdminBusinesses/AdminBusinessesScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    useRouter: () => ({ navigate: jest.fn() }),
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
  };
});

jest.mock('@/data/repositories/profileRepository', () => ({
  profileRepository: { getMyProfile: jest.fn() },
}));

jest.mock('@/services/profileImageService', () => ({
  profileImageService: { getAvatar: jest.fn() },
}));

jest.mock('@/features/profile/components/MyBusinessesSection', () => ({
  MyBusinessesSection: () => null,
}));

const mockSupabase = supabase as unknown as SupabaseMock;
type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

function business(overrides: Partial<AdminBusiness> = {}): AdminBusiness {
  return {
    id: 'b1',
    name: 'Nova trgovina',
    legalName: 'Nova trgovina d.o.o.',
    registrationNumber: '7654321000',
    taxNumber: 'SI87654321',
    email: 'info@nova.si',
    phone: '041 123 456',
    websiteUrl: null,
    status: 'PENDING',
    rejectionReason: null,
    isActive: true,
    createdAt: new Date(2027, 0, 1, 12).toISOString(),
    address: 'Slovenska 1, 1000 Ljubljana',
    locationName: 'Center',
    ownerName: 'Ana Novak',
    ownerEmail: 'kupec@bigdeal.test',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('adminRepository', () => {
  it('preveri admina; napaka pomeni, da ni admin', async () => {
    mockSupabase.rpc.mockResolvedValueOnce({ data: true, error: null });
    await expect(adminRepository.isPlatformAdmin()).resolves.toBe(true);

    mockSupabase.rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(adminRepository.isPlatformAdmin()).resolves.toBe(false);

    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: { message: 'x' } });
    await expect(adminRepository.isPlatformAdmin()).resolves.toBe(false);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('is_platform_admin');
  });

  it('naloži podjetja po stanju in sestavi naslov ter lastnika', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [
        {
          business_id: 'b1',
          name: 'Nova',
          legal_name: 'Nova d.o.o.',
          registration_number: '1',
          tax_number: 'SI1',
          email: 'a@b.si',
          phone: null,
          website_url: null,
          verification_status: 'PENDING',
          rejection_reason: null,
          is_active: true,
          created_at: '2027-01-01T10:00:00Z',
          location_name: 'Center',
          street_address: 'Slovenska 1',
          postal_code: '1000',
          city: 'Ljubljana',
          owner_first_name: 'Ana',
          owner_last_name: null,
          owner_email: 'ana@b.si',
        },
        {
          business_id: 'b2',
          name: 'Brez',
          legal_name: 'Brez d.o.o.',
          registration_number: '2',
          tax_number: 'SI2',
          email: 'c@d.si',
          phone: null,
          website_url: null,
          verification_status: 'PENDING',
          rejection_reason: null,
          is_active: true,
          created_at: '2027-01-01T10:00:00Z',
          location_name: null,
          street_address: null,
          postal_code: null,
          city: null,
          owner_first_name: null,
          owner_last_name: null,
          owner_email: null,
        },
      ],
      error: null,
    });

    const [first, second] = await adminRepository.getBusinesses('PENDING');

    expect(mockSupabase.rpc).toHaveBeenCalledWith('admin_get_businesses', { p_status: 'PENDING' });
    expect(first).toMatchObject({ address: 'Slovenska 1, 1000 Ljubljana', ownerName: 'Ana' });
    expect(second).toMatchObject({ address: null, ownerName: null });
  });

  it('potrdi, zavrne in prenese napake', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: null });
    await adminRepository.verifyBusiness('b1');
    await adminRepository.rejectBusiness('b1', '  Manjka dokazilo ');

    expect(mockSupabase.rpc).toHaveBeenCalledWith('admin_verify_business', { p_business_id: 'b1' });
    expect(mockSupabase.rpc).toHaveBeenCalledWith('admin_reject_business', {
      p_business_id: 'b1',
      p_reason: 'Manjka dokazilo',
    });

    const error = { message: 'FORBIDDEN' };
    mockSupabase.rpc.mockResolvedValue({ data: null, error });
    await expect(adminRepository.getBusinesses('PENDING')).rejects.toBe(error);
    await expect(adminRepository.verifyBusiness('b1')).rejects.toBe(error);
    await expect(adminRepository.rejectBusiness('b1', 'x')).rejects.toBe(error);

    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(adminRepository.getBusinesses('VERIFIED')).resolves.toEqual([]);
  });

  it.each([
    [{ message: 'FORBIDDEN' }, 'Za to dejanje nimaš administratorskih pravic.'],
    [{ message: 'REASON_REQUIRED' }, 'Vnesi razlog zavrnitve.'],
    [{ message: 'BUSINESS_NOT_FOUND' }, 'Podjetja ni več. Osveži seznam.'],
    [new TypeError('Network request failed'), 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.'],
    [null, 'Dejanja ni bilo mogoče izvesti. Poskusi znova.'],
  ])('sporočilo za %p', (error, message) => {
    expect(getAdminErrorMessage(error)).toBe(message);
  });
});

describe('AdminBusinessesScreen', () => {
  it('prikaže čakajoča podjetja s podatki in jih potrdi', async () => {
    const user = userEvent.setup();
    jest.spyOn(adminRepository, 'getBusinesses').mockResolvedValue([business()]);
    const verify = jest.spyOn(adminRepository, 'verifyBusiness').mockResolvedValue();
    await render(<AdminBusinessesScreen />);

    expect(await screen.findByText('Nova trgovina')).toBeOnTheScreen();
    expect(screen.getByText('SI87654321')).toBeOnTheScreen();
    expect(screen.getByText('Center, Slovenska 1, 1000 Ljubljana')).toBeOnTheScreen();
    expect(screen.getByText('Ana Novak, kupec@bigdeal.test')).toBeOnTheScreen();
    expect(screen.getByText('Prijava: 1. 1. 2027')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Potrdi' }));

    expect(verify).toHaveBeenCalledWith('b1');
    expect(
      await screen.findByText('Nova trgovina je potrjeno. Lastnik je dobil obvestilo.')
    ).toBeOnTheScreen();
    expect(screen.getByText('Ni podjetij, ki čakajo na potrditev.')).toBeOnTheScreen();
  });

  it('zavrnitev zahteva razlog, prekliči pa vrne gumbe', async () => {
    const user = userEvent.setup();
    jest.spyOn(adminRepository, 'getBusinesses').mockResolvedValue([business()]);
    const reject = jest
      .spyOn(adminRepository, 'rejectBusiness')
      .mockRejectedValueOnce({ message: 'BUSINESS_NOT_FOUND' })
      .mockResolvedValueOnce();
    await render(<AdminBusinessesScreen />);

    await user.press(await screen.findByRole('button', { name: 'Zavrni' }));
    await user.press(screen.getByRole('button', { name: 'Prekliči' }));
    expect(screen.getByRole('button', { name: 'Potrdi' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Zavrni' }));
    await user.press(screen.getByRole('button', { name: 'Zavrni podjetje' }));
    expect(screen.getByText(/Vnesi razlog. Lastnik ga bo videl/)).toBeOnTheScreen();
    expect(reject).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Razlog zavrnitve'), 'Podatki se ne ujemajo');
    await user.press(screen.getByRole('button', { name: 'Zavrni podjetje' }));
    expect(await screen.findByText('Podjetja ni več. Osveži seznam.')).toBeOnTheScreen();
    expect(screen.getByText('Nova trgovina')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Zavrni podjetje' }));
    expect(reject).toHaveBeenLastCalledWith('b1', 'Podatki se ne ujemajo');
    expect(
      await screen.findByText('Nova trgovina je zavrnjeno. Lastnik je dobil obvestilo z razlogom.')
    ).toBeOnTheScreen();
  });

  it('zavihki naložijo potrjena in zavrnjena podjetja', async () => {
    const user = userEvent.setup();
    const load = jest.spyOn(adminRepository, 'getBusinesses').mockImplementation(async (status) => {
      if (status === 'VERIFIED') return [business({ id: 'v', name: 'Potrjena pekarna', status: 'VERIFIED' })];
      if (status === 'REJECTED') {
        return [
          business({
            id: 'r',
            name: 'Zavrnjena trgovina',
            status: 'REJECTED',
            rejectionReason: 'Lažni podatki',
            isActive: false,
          }),
        ];
      }
      return [];
    });
    await render(<AdminBusinessesScreen />);

    expect(await screen.findByText('Ni podjetij, ki čakajo na potrditev.')).toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Potrjena' }));
    expect(await screen.findByText('Potrjena pekarna')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Potrdi' })).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Zavrnjena' }));
    const card = await screen.findByText('Zavrnjena trgovina');
    expect(card).toBeOnTheScreen();
    expect(screen.getByText('Lažni podatki')).toBeOnTheScreen();
    expect(screen.getByText('Podjetje je deaktivirano.')).toBeOnTheScreen();
    // Zavrnjeno podjetje lahko admin pozneje vseeno potrdi.
    expect(screen.getByRole('button', { name: 'Potrdi' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Zavrni' })).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Zavrnjena' }));
    expect(load).toHaveBeenCalledTimes(3);

    load.mockResolvedValue([]);
    await user.press(screen.getByRole('tab', { name: 'Potrjena' }));
    expect(await screen.findByText('Ni potrjenih podjetij.')).toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Zavrnjena' }));
    expect(await screen.findByText('Ni zavrnjenih podjetij.')).toBeOnTheScreen();
  });

  it('napaka pri nalaganju in ponoven poskus', async () => {
    const user = userEvent.setup();
    jest
      .spyOn(adminRepository, 'getBusinesses')
      .mockRejectedValueOnce({ message: 'FORBIDDEN' })
      .mockResolvedValueOnce([business()]);
    await render(<AdminBusinessesScreen />);

    expect(await screen.findByText('Za to dejanje nimaš administratorskih pravic.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Poskusi znova' }));
    expect(await screen.findByText('Nova trgovina')).toBeOnTheScreen();
  });

  it('med potrjevanjem drugo dejanje ne steče', async () => {
    const user = userEvent.setup();
    jest
      .spyOn(adminRepository, 'getBusinesses')
      .mockResolvedValue([business(), business({ id: 'b2', name: 'Druga trgovina' })]);
    let finish: () => void = () => {};
    const verify = jest
      .spyOn(adminRepository, 'verifyBusiness')
      .mockImplementation(() => new Promise<void>((resolve) => { finish = resolve; }));
    await render(<AdminBusinessesScreen />);

    await screen.findByText('Druga trgovina');
    const [first, second] = screen.getAllByRole('button', { name: 'Potrdi' });
    await user.press(first);
    await user.press(second);

    expect(verify).toHaveBeenCalledTimes(1);
    finish();
    expect(await screen.findByText(/je potrjeno/)).toBeOnTheScreen();
    expect(screen.getByText('Druga trgovina')).toBeOnTheScreen();
  });
});

describe('Administracija v profilu', () => {
  const user = {
    id: 'admin',
    email: 'admin@bigdeal.test',
    app_metadata: { providers: ['email'] },
    user_metadata: {},
  } as unknown as User;

  beforeEach(() => {
    (profileRepository as unknown as Record<string, AsyncMock>).getMyProfile.mockResolvedValue({
      id: 'admin',
      firstName: 'Luka',
      lastName: 'Zupan',
      birthDate: null,
      avatarPath: null,
    });
    (profileImageService as unknown as Record<string, AsyncMock>).getAvatar.mockResolvedValue(null);
  });

  it('admin vidi vrstico Administracija, ki odpre pregled podjetij', async () => {
    const press = userEvent.setup();
    jest.spyOn(adminRepository, 'isPlatformAdmin').mockResolvedValue(true);
    jest.spyOn(adminRepository, 'getBusinesses').mockResolvedValue([]);
    await render(<ProfileScreen user={user} />);

    await press.press(await screen.findByRole('button', { name: 'Administracija' }));

    expect(await screen.findByText('Ni podjetij, ki čakajo na potrditev.')).toBeOnTheScreen();
  });

  it('ostali uporabniki vrstice ne vidijo', async () => {
    jest.spyOn(adminRepository, 'isPlatformAdmin').mockResolvedValue(false);
    await render(<ProfileScreen user={user} />);

    await screen.findByText('Luka Zupan');
    expect(screen.queryByRole('button', { name: 'Administracija' })).toBeNull();
  });
});
