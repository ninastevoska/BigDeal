import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import { providerRepository, type ProviderBusiness } from '@/data/repositories/providerRepository';
import {
  formatCustomerName,
  formatPickupDay,
  groupPickups,
  providerReservationsRepository,
  type ProviderReservation,
} from '@/data/repositories/providerReservationsRepository';
import { businessRegistrationRepository } from '@/data/repositories/businessRegistrationRepository';
import { supabase } from '@/data/supabase/client';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import { BusinessPicker } from '../components/BusinessPicker';
import PickupsOverviewScreen from '../screens/PickupsOverview/PickupsOverviewScreen';
import ProviderStartScreen from '../screens/ProviderStart/ProviderStartScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

jest.mock('@/data/repositories/providerRepository', () => ({
  providerRepository: {
    getMyBusinesses: jest.fn(),
    getFirstName: jest.fn(),
    getTodayPickupCount: jest.fn(),
  },
}));

const mockRouter = { navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockStored = new Map<string, string>();
jest.mock('@/data/storage/selectedBusinessStorage', () => ({
  selectedBusinessStorage: {
    get: (userId: string) => Promise.resolve(mockStored.get(userId) ?? null),
    set: (userId: string, businessId: string) => {
      mockStored.set(userId, businessId);
      return Promise.resolve();
    },
    clear: () => Promise.resolve(),
  },
}));

jest.mock('@/shared/hooks/useUserLocation', () => ({
  useUserLocation: () => ({ loading: false, requestLocation: jest.fn() }),
}));

const mockSupabase = supabase as unknown as SupabaseMock;
type AsyncMock = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const repo = providerRepository as unknown as Record<string, AsyncMock>;

const permissions = {
  canManageOffers: true,
  canManageReservations: true,
  canConfirmPickups: true,
  canViewStatistics: true,
  canManageTeam: true,
  canViewAuditLogs: true,
};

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
    permissions,
    ...overrides,
  } as ProviderBusiness;
}

const bakery = business();
const cafe = business({ id: 'b2', name: 'Kavarna Aroma', locationName: 'Kavarna Center' });

// Danes je torek, 5. januar 2027, ob 10:00 (lokalni čas).
const NOW = new Date(2027, 0, 5, 10, 0);

function at(day: number, hour: number, minute = 0): string {
  return new Date(2027, 0, day, hour, minute).toISOString();
}

function reservation(overrides: Partial<ProviderReservation> = {}): ProviderReservation {
  return {
    id: 'r1',
    code: 'BD-1',
    status: 'CONFIRMED',
    quantity: 1,
    totalPrice: 4,
    offerTitle: 'Paket svežega peciva',
    customerName: 'Ana N.',
    pickupStartsAt: at(5, 16),
    pickupEndsAt: at(5, 18),
    completedAt: null,
    cancellationReason: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  mockStored.clear();
  mockSupabase.auth.getSession.mockResolvedValue({
    data: { session: { user: { id: 'user-1' } } },
    error: null,
  });
  mockSupabase.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  });
  repo.getFirstName.mockResolvedValue('Sara');
  repo.getTodayPickupCount.mockResolvedValue(2);
  repo.getMyBusinesses.mockResolvedValue([bakery, cafe]);
});

describe('Izbira podjetja in shranjena izbira', () => {
  it('izbrano podjetje si zapomni in ga ob naslednjem vstopu odpre takoj', async () => {
    const user = userEvent.setup();
    const first = await render(<ProviderStartScreen />);

    await user.press(await screen.findByRole('button', { name: 'Kavarna Aroma' }));
    expect(await screen.findByText('Živjo, Sara!')).toBeOnTheScreen();
    expect(mockStored.get('user-1')).toBe('b2');

    await first.unmount();
    await render(<ProviderStartScreen />);

    expect(await screen.findByText('Kavarna Aroma')).toBeOnTheScreen();
    expect(screen.getByText('Živjo, Sara!')).toBeOnTheScreen();
    expect(screen.queryByText('Izberi podjetje')).toBeNull();
  });

  it('podjetje iz profila ima prednost pred shranjenim in se shrani', async () => {
    mockStored.set('user-1', 'b2');
    await render(<ProviderStartScreen initialBusinessId="b1" />);

    expect(await screen.findByText('Pekarna Zlato Zrno')).toBeOnTheScreen();
    expect(mockStored.get('user-1')).toBe('b1');
  });

  it('shranjeno podjetje, ki ne obstaja več, pokaže izbiro', async () => {
    mockStored.set('user-1', 'izbrisano');
    await render(<ProviderStartScreen />);

    expect(await screen.findByText('Izberi podjetje')).toBeOnTheScreen();
  });

  it('z zahtevo za izbiro pokaže izbiro tudi pri enem podjetju, Zamenjaj pa vrne nanjo', async () => {
    const user = userEvent.setup();
    repo.getMyBusinesses.mockResolvedValue([bakery]);
    await render(<ProviderStartScreen openPicker />);

    expect(await screen.findByText('Izberi podjetje')).toBeOnTheScreen();
    expect(screen.getByText(/Izbiro si zapomnimo/)).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pekarna Zlato Zrno' }));
    expect(await screen.findByText('Živjo, Sara!')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Zamenjaj podjetje' }));
    expect(await screen.findByText('Izberi podjetje')).toBeOnTheScreen();
  });

  it('na izbiri ustvari novo podjetje in se vrne na izbiro z novim podjetjem', async () => {
    const user = userEvent.setup();
    const newBusiness = business({ id: 'b3', name: 'Nova trgovina', verificationStatus: 'PENDING' });
    jest.spyOn(businessRegistrationRepository, 'registerBusiness').mockResolvedValue('b3');
    await render(<ProviderStartScreen />);

    await user.press(await screen.findByRole('button', { name: 'Ustvari novo podjetje' }));
    expect(screen.getByText('Ustvari podjetje')).toBeOnTheScreen();

    const fields: [string, string][] = [
      ['Ime podjetja', 'Nova trgovina'],
      ['Uradni naziv', 'Nova trgovina d.o.o.'],
      ['Matična številka', '7654321000'],
      ['Davčna številka', 'SI87654321'],
      ['E-pošta podjetja', 'info@nova.si'],
      ['Ulica in hišna številka', 'Slovenska 1'],
      ['Poštna številka', '1000'],
      ['Kraj', 'Ljubljana'],
      ['Zemljepisna širina', '46.05'],
      ['Zemljepisna dolžina', '14.5'],
    ];
    for (const [label, value] of fields) {
      await user.type(screen.getByLabelText(label), value);
    }

    repo.getMyBusinesses.mockResolvedValue([bakery, cafe, newBusiness]);
    await user.press(screen.getByRole('button', { name: 'Oddaj v preverjanje' }));

    expect(await screen.findByRole('button', { name: 'Nova trgovina' })).toBeOnTheScreen();
    expect(screen.getByText('Izberi podjetje')).toBeOnTheScreen();
  });

  it('opis izbire se prilagodi številu podjetij, gumb za novo podjetje pa je neobvezen', async () => {
    await render(<BusinessPicker businesses={[bakery, cafe]} onSelect={() => {}} onOpenBuyer={() => {}} />);

    expect(screen.getByText(/Sodeluješ v več podjetjih/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ustvari novo podjetje' })).toBeNull();
  });
});

describe('Prevzemi v ponudnikovem delu', () => {
  it('gumb Prevzemi odpre pregled, skeniranje pa zaslon za QR-kodo', async () => {
    const user = userEvent.setup();
    repo.getMyBusinesses.mockResolvedValue([bakery]);
    jest.spyOn(providerReservationsRepository, 'getPickups').mockResolvedValue([]);
    await render(<ProviderStartScreen />);

    await user.press(await screen.findByRole('button', { name: 'Prevzemi, 2' }));
    expect(await screen.findByText('Prihodnji prevzemi')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Skeniraj QR-kodo' }));
    expect(await screen.findByText(/Vnesi kodo|QR/)).toBeOnTheScreen();
  });

  it('brez pravice do prevzemov skeniranja ni, pregled pa je dostopen', async () => {
    const user = userEvent.setup();
    repo.getMyBusinesses.mockResolvedValue([
      business({
        role: 'EMPLOYEE',
        permissions: { ...permissions, canConfirmPickups: false, canManageTeam: false },
      }),
    ]);
    jest.spyOn(providerReservationsRepository, 'getPickups').mockResolvedValue([]);
    await render(<ProviderStartScreen />);

    await user.press(await screen.findByRole('button', { name: 'Prevzemi, 2' }));
    expect(await screen.findByText('Prihodnji prevzemi')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skeniraj QR-kodo' })).toBeNull();

    await user.press(screen.getByRole('button', { name: '‹ Nazaj' }));
    expect(await screen.findByText('Živjo, Sara!')).toBeOnTheScreen();
  });
});

describe('groupPickups', () => {
  it('razdeli današnje na čaka, prevzeto in ostalo ter prihodnje po dnevih', () => {
    const overview = groupPickups(
      [
        reservation({ id: 'later', pickupStartsAt: at(5, 17) }),
        reservation({ id: 'soon', pickupStartsAt: at(5, 11) }),
        reservation({ id: 'done1', status: 'COMPLETED', completedAt: at(5, 8) }),
        reservation({ id: 'done2', status: 'COMPLETED', completedAt: at(5, 9) }),
        reservation({ id: 'noshow', status: 'EXPIRED', pickupStartsAt: at(5, 7) }),
        reservation({ id: 'tomorrow', pickupStartsAt: at(6, 9) }),
        reservation({ id: 'friday', pickupStartsAt: at(8, 12) }),
        reservation({ id: 'friday-done', status: 'COMPLETED', pickupStartsAt: at(8, 14) }),
        reservation({ id: 'cancelled', status: 'CANCELLED', pickupStartsAt: at(7, 9) }),
      ],
      NOW
    );

    const ids = (items: ProviderReservation[]) => items.map((item) => item.id);

    expect(ids(overview.today.waiting)).toEqual(['soon', 'later']);
    expect(ids(overview.today.completed)).toEqual(['done2', 'done1']);
    expect(ids(overview.today.other)).toEqual(['noshow']);
    expect(overview.upcoming.map((day) => [day.label, ids(day.reservations)])).toEqual([
      ['Jutri, 6. 1.', ['tomorrow']],
      ['Petek, 8. 1.', ['friday', 'friday-done']],
    ]);
    expect(overview.upcomingCancelled).toBe(1);
  });

  it('prazen seznam in oblikovanje imen ter dni', () => {
    expect(groupPickups([], NOW)).toEqual({
      today: { waiting: [], completed: [], other: [] },
      upcoming: [],
      upcomingCancelled: 0,
    });
    expect(formatCustomerName('Ana', 'Novak')).toBe('Ana N.');
    expect(formatCustomerName('Ana', null)).toBe('Ana');
    expect(formatCustomerName(null, ' ')).toBe('Kupec');
    expect(formatCustomerName('', 'Novak')).toBe('N.');
    expect(formatPickupDay(new Date(2027, 0, 10), NOW)).toBe('Nedelja, 10. 1.');
  });

  it('repozitorij naloži današnje in prihodnje rezervacije podjetja', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [
        {
          reservation_id: 'r1',
          reservation_code: 'BD-1',
          status: 'COMPLETED',
          quantity: 2,
          total_price: '8.00',
          offer_title: 'Paket',
          customer_first_name: 'Ana',
          customer_last_name: 'Novak',
          pickup_starts_at: at(5, 16),
          pickup_ends_at: at(5, 18),
          completed_at: at(5, 9),
          cancellation_reason: null,
        },
      ],
      error: null,
    });

    const [item] = await providerReservationsRepository.getPickups('b1', NOW);

    expect(mockSupabase.rpc).toHaveBeenCalledWith('get_business_reservations', {
      p_business_id: 'b1',
      p_from: new Date(2027, 0, 5).toISOString(),
    });
    expect(item).toMatchObject({ id: 'r1', customerName: 'Ana N.', totalPrice: 8, status: 'COMPLETED' });

    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(providerReservationsRepository.getPickups('b1')).resolves.toEqual([]);

    const error = { message: 'FORBIDDEN' };
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error });
    await expect(providerReservationsRepository.getPickups('b1')).rejects.toBe(error);
  });
});

describe('PickupsOverviewScreen', () => {
  function mockPickups(items: ProviderReservation[] | Error) {
    const spy = jest.spyOn(providerReservationsRepository, 'getPickups');
    if (items instanceof Error) spy.mockRejectedValueOnce(items);
    else spy.mockResolvedValue(items);
    return spy;
  }

  const today = new Date();
  const todayAt = (hour: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate(), hour).toISOString();
  const inDays = (days: number, hour: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, hour).toISOString();

  it('zgoraj prikaže današnje po zavihkih, spodaj prihodnje', async () => {
    const user = userEvent.setup();
    mockPickups([
      reservation({ id: 'w', customerName: 'Ana N.', pickupStartsAt: todayAt(23), pickupEndsAt: todayAt(23) }),
      reservation({
        id: 'c',
        customerName: 'Jan K.',
        status: 'COMPLETED',
        pickupStartsAt: todayAt(8),
        completedAt: todayAt(9),
      }),
      reservation({
        id: 'x',
        customerName: 'Eva M.',
        status: 'CANCELLED_BY_PROVIDER',
        cancellationReason: 'Zmanjkalo peciva',
        pickupStartsAt: todayAt(7),
      }),
      reservation({ id: 'u', customerName: 'Tilen M.', pickupStartsAt: inDays(2, 12), pickupEndsAt: inDays(2, 13) }),
      reservation({ id: 'uc', status: 'CANCELLED', pickupStartsAt: inDays(3, 12) }),
    ]);
    await render(<PickupsOverviewScreen businessId="b1" businessName="Pekarna" onBack={() => {}} />);

    expect(await screen.findByText('Ana N.')).toBeOnTheScreen();
    expect(screen.getByText('1 čaka · 1 prevzeto')).toBeOnTheScreen();
    expect(screen.getByText('Tilen M.')).toBeOnTheScreen();
    expect(screen.getByText('Preklicane prihodnje rezervacije: 1')).toBeOnTheScreen();
    expect(screen.queryByText('Jan K.')).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Prevzeto (1)' }));
    expect(screen.getByText('Jan K.')).toBeOnTheScreen();
    expect(screen.getByText(/Prevzeto ob/)).toBeOnTheScreen();
    expect(screen.queryByText('Ana N.')).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Ostalo (1)' }));
    expect(screen.getByText('Preklicano: Zmanjkalo peciva')).toBeOnTheScreen();

    expect(screen.getByText(/Akcijske ponudbe kupci izkoristijo/)).toBeOnTheScreen();
  });

  it('prazni razdelki imajo razlago, brez pravice ni gumba za skeniranje', async () => {
    const user = userEvent.setup();
    mockPickups([]);
    await render(<PickupsOverviewScreen businessId="b1" businessName="Pekarna" onBack={() => {}} />);

    expect(await screen.findByText('Danes ni več prevzemov, ki čakajo.')).toBeOnTheScreen();
    expect(screen.getByText('Za naslednje dni še ni rezervacij.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skeniraj QR-kodo' })).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Prevzeto (0)' }));
    expect(screen.getByText('Danes še ni prevzetih rezervacij.')).toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Ostalo (0)' }));
    expect(screen.getByText('Danes ni preklicanih ali poteklih rezervacij.')).toBeOnTheScreen();
  });

  it('napaka pri nalaganju, ponoven poskus, osvežitev, skeniranje in nazaj', async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();
    const onScan = jest.fn();
    const spy = mockPickups(new Error('offline'));
    spy.mockResolvedValue([]);
    await render(
      <PickupsOverviewScreen businessId="b1" businessName="Pekarna" onBack={onBack} onScan={onScan} />
    );

    expect(await screen.findByText('Prevzemov ni bilo mogoče naložiti')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Poskusi znova' }));
    expect(await screen.findByText('Prihodnji prevzemi')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Osveži prevzeme' }));
    expect(spy).toHaveBeenCalledTimes(3);

    await user.press(screen.getByRole('button', { name: 'Skeniraj QR-kodo' }));
    expect(onScan).toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: '‹ Nazaj' }));
    expect(onBack).toHaveBeenCalled();
  });
});
