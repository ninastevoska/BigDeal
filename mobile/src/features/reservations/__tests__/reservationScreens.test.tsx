import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import {
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';

import {
  buyerReservationRepository,
  type MyReservation,
} from '@/data/repositories/buyerReservationRepository';

import { useAuthSession } from '@/shared/hooks/useAuthSession';

import ReservationsTabScreen from '../screens/ReservationsTab/ReservationsTabScreen';

jest.mock('@/data/repositories/buyerReservationRepository', () => ({
  buyerReservationRepository: {
    getMyReservations: jest.fn(),
    getQr: jest.fn(),
    cancelReservation: jest.fn(),
  },
  getReservationErrorMessage: () =>
    'Rezervacije trenutno ni mogoče obdelati.',
}));

jest.mock('@/shared/hooks/useAuthSession', () => ({
  useAuthSession: jest.fn(),
}));

// Simulacija navigacije in fokusa zaslona.
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    useFocusEffect: (effect: () => void | (() => void)) =>
      React.useEffect(effect, [effect]),

    useRouter: () => ({
      push: jest.fn(),
      navigate: jest.fn(),
    }),
  };
});

// Prijavni obrazec ima že svoje avtomatizirane teste.
jest.mock('@/features/auth/screens/Auth/AuthScreen', () => ({
  __esModule: true,
  default: ({ description }: { description: string }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');

    return <Text>{description}</Text>;
  },
}));

// Preverjamo prikaz QR-kode, ne algoritma za njeno generiranje.
jest.mock('react-native-qrcode-svg', () => ({
  __esModule: true,
  default: () => null,
}));

// Zaslon ponudbe nadomestimo s preprostim prikazom ID-ja.
jest.mock(
  '@/features/offers/screens/ReservableDetails/ReservableDetailsScreen',
  () => ({
    __esModule: true,

    default: ({ offerId }: { offerId: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Text } = require('react-native');

      return <Text>{`Ponudba: ${offerId}`}</Text>;
    },
  })
);

jest.mock('../screens/Reservation/ReservationScreen', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock(
  '../screens/ReservationConfirmation/ReservationConfirmationScreen',
  () => ({
    __esModule: true,
    default: () => null,
  })
);

const mockRepository = jest.mocked(
  buyerReservationRepository
);

const mockSession = useAuthSession as unknown as jest.Mock<
  () => unknown
>;

// Časovne vrednosti določimo relativno glede na trenutni čas,
// da testi ne postanejo neveljavni zaradi poteka datuma.
function futureDate(hours: number): string {
  return new Date(
    Date.now() + hours * 60 * 60 * 1000
  ).toISOString();
}

function createReservation(
  overrides: Partial<MyReservation> = {}
): MyReservation {
  return {
    id: 'reservation-1',
    reservationCode: 'BD-TEST01',
    status: 'CONFIRMED',

    offerId: 'offer-1',
    offerTitle: 'Zajtrkovalni paket',
    imageUrl: null,

    businessId: 'business-1',
    businessName: 'Pekarna Zlato Zrno',

    locationId: 'location-1',
    locationName: 'Pekarna Maribor',
    streetAddress: 'Glavni trg 5',
    city: 'Maribor',
    latitude: 46.5547,
    longitude: 15.6459,

    quantity: 2,
    unitPrice: 4.5,
    originalUnitPrice: 7.5,
    totalPrice: 9,
    savings: 6,
    currency: 'EUR',

    pickupStartsAt: futureDate(24),
    pickupEndsAt: futureDate(26),
    expiresAt: futureDate(26.25),

    canCancel: true,
    createdAt: new Date().toISOString(),
    cancelledAt: null,
    cancellationReason: null,
    completedAt: null,

    ...overrides,
  };
}

let activeReservation: MyReservation;
let cancelledReservation: MyReservation;

beforeEach(() => {
  jest.clearAllMocks();

  activeReservation = createReservation();

  cancelledReservation = createReservation({
    id: 'reservation-2',
    offerId: 'offer-2',
    offerTitle: 'Paket svežega kruha',
    status: 'CANCELLED',
    canCancel: false,
    cancelledAt: new Date().toISOString(),
  });

  mockSession.mockReturnValue({
    user: { id: 'buyer-1' },
    loading: false,
  });

  mockRepository.getMyReservations.mockResolvedValue([
    activeReservation,
    cancelledReservation,
  ]);

  mockRepository.getQr.mockResolvedValue({
    reservationCode: activeReservation.reservationCode,
    qrToken: 'test-qr-token',
    expiresAt: activeReservation.expiresAt,
  });

  mockRepository.cancelReservation.mockResolvedValue(
    undefined
  );
});

describe('ReservationsTabScreen', () => {
  it('neprijavljenemu uporabniku prikaže prijavo', async () => {
    mockSession.mockReturnValue({
      user: null,
      loading: false,
    });

    await render(<ReservationsTabScreen />);

    expect(
      screen.getByText(
        'Prijavi se za pregled in upravljanje svojih rezervacij.'
      )
    ).toBeOnTheScreen();

    expect(
      mockRepository.getMyReservations
    ).not.toHaveBeenCalled();
  });

  it('ločeno prikaže aktivne in pretekle rezervacije', async () => {
    const user = userEvent.setup();

    await render(<ReservationsTabScreen />);

    expect(
      await screen.findByText('Aktivne (1)')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Zajtrkovalni paket')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Paket svežega kruha')
    ).toBeNull();

    await user.press(
      screen.getByRole('button', { name: 'Pretekle' })
    );

    expect(
      screen.getByText('Paket svežega kruha')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Preklicana')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Zajtrkovalni paket')
    ).toBeNull();
  });

  it('pri aktivni rezervaciji pridobi in prikaže QR-kodo', async () => {
    const user = userEvent.setup();

    await render(<ReservationsTabScreen />);

    await user.press(
      await screen.findByRole('button', {
        name: 'Pokaži QR-kodo za Zajtrkovalni paket',
      })
    );

    expect(
      await screen.findByLabelText(
        'QR-koda za prevzem rezervacije'
      )
    ).toBeOnTheScreen();

    expect(
      screen.getByText('BD-TEST01')
    ).toBeOnTheScreen();

    expect(
      mockRepository.getQr
    ).toHaveBeenCalledWith('reservation-1');
  });

  it('pri pretekli rezervaciji ne omogoča QR-kode ali preklica', async () => {
    const user = userEvent.setup();

    await render(<ReservationsTabScreen />);

    await screen.findByText('Aktivne (1)');

    await user.press(
      screen.getByRole('button', { name: 'Pretekle' })
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Podrobnosti rezervacije Paket svežega kruha',
      })
    );

    expect(
      await screen.findByText('Preklicana')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Tvoja koda za prevzem')
    ).toBeNull();

    expect(
      screen.queryByRole('button', {
        name: 'Prekliči rezervacijo',
      })
    ).toBeNull();

    expect(
      mockRepository.getQr
    ).not.toHaveBeenCalled();
  });

  it('po potrditvi preklica premakne rezervacijo med pretekle', async () => {
    const user = userEvent.setup();

    mockRepository.getMyReservations.mockResolvedValue([
      activeReservation,
    ]);

    mockRepository.cancelReservation.mockImplementation(
      async () => {
        mockRepository.getMyReservations.mockResolvedValue([
          {
            ...activeReservation,
            status: 'CANCELLED',
            canCancel: false,
            cancelledAt: new Date().toISOString(),
          },
        ]);
      }
    );

    await render(<ReservationsTabScreen />);

    await user.press(
      await screen.findByRole('button', {
        name: 'Pokaži QR-kodo za Zajtrkovalni paket',
      })
    );

    await user.press(
      await screen.findByRole('button', {
        name: 'Prekliči rezervacijo',
      })
    );

    expect(
      mockRepository.cancelReservation
    ).not.toHaveBeenCalled();

    await user.press(
      screen.getByRole('button', {
        name: 'Potrdi preklic',
      })
    );

    expect(
      await screen.findByText('Aktivne (0)')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Preklicana')
    ).toBeOnTheScreen();

    expect(
      screen.getByRole('button', { name: 'Pretekle' })
    ).toBeSelected();

    expect(
      mockRepository.cancelReservation
    ).toHaveBeenCalledWith('reservation-1');
  });

  it('pri pretekli rezervaciji odpre pripadajočo ponudbo', async () => {
    const user = userEvent.setup();

    await render(<ReservationsTabScreen />);

    await screen.findByText('Aktivne (1)');

    await user.press(
      screen.getByRole('button', { name: 'Pretekle' })
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Poglej ponudbo Paket svežega kruha',
      })
    );

    expect(
      screen.getByText('Ponudba: offer-2')
    ).toBeOnTheScreen();
  });
});