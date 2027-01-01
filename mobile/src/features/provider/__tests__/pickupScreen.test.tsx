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
  providerPickupRepository,
  type PickupReservation,
} from '@/data/repositories/providerPickupRepository';

import PickupScreen from '../screens/Pickup/PickupScreen';

jest.mock('@/data/repositories/providerPickupRepository', () => ({
  providerPickupRepository: {
    verify: jest.fn(),
    confirm: jest.fn(),
  },

  getPickupErrorMessage: () =>
    'Koda ni veljavna za izbrano podjetje. Preveri kodo in poskusi znova.',
}));

// Kamero nadomestimo s simulacijo zaznane QR-kode.
// Tako lahko test izvajamo tudi brez fizične kamere.
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [
    { granted: true },
    jest.fn(),
  ],

  CameraView: ({
    onBarcodeScanned,
  }: {
    onBarcodeScanned: (result: {
      data: string;
      type: string;
    }) => void;
  }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pressable, Text } = require('react-native');

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Simuliraj skeniranje"
        onPress={() =>
          onBarcodeScanned({
            data: 'BDQR-test-token',
            type: 'qr',
          })
        }
      >
        <Text>Simuliraj skeniranje</Text>
      </Pressable>
    );
  },
}));

const mockRepository = jest.mocked(
  providerPickupRepository
);

const reservation: PickupReservation = {
  id: 'reservation-1',
  reservationCode: 'BD-TEST01',
  status: 'CONFIRMED',
  canConfirm: true,

  offerId: 'offer-1',
  offerTitle: 'Zajtrkovalni paket',

  businessId: 'business-1',
  locationId: 'location-1',

  customerFirstName: 'Ana',
  customerLastName: 'Novak',

  quantity: 2,
  unitPrice: 4.5,
  originalUnitPrice: 7.5,
  totalPrice: 9,

  pickupStartsAt: '2027-01-05T08:00:00Z',
  pickupEndsAt: '2027-01-05T10:00:00Z',
  completedAt: null,
};

function renderPickup() {
  return render(
    <PickupScreen
      businessId="business-1"
      businessName="Pekarna Zlato Zrno"
      onBack={() => {}}
    />
  );
}

beforeEach(() => {
  jest.resetAllMocks();

  mockRepository.verify.mockResolvedValue(
    reservation
  );

  mockRepository.confirm.mockResolvedValue(
    undefined
  );
});

describe('PickupScreen', () => {
  it('preveri ročno vneseno kodo, potrdi prevzem in omogoči naslednji prevzem', async () => {
    const user = userEvent.setup();

    await renderPickup();

    await user.type(
      screen.getByLabelText('Prevzemna koda'),
      'BD-TEST01'
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Preveri kodo',
      })
    );

    expect(
      mockRepository.verify
    ).toHaveBeenCalledWith(
      'BD-TEST01',
      'business-1'
    );

    expect(
      await screen.findByText('Veljavna rezervacija')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Zajtrkovalni paket')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Ana Novak')
    ).toBeOnTheScreen();

    // Samo preverjanje kode ne sme potrditi prevzema.
    expect(
      mockRepository.confirm
    ).not.toHaveBeenCalled();

    await user.press(
      screen.getByRole('button', {
        name: 'Potrdi prevzem',
      })
    );

    expect(
      mockRepository.confirm
    ).toHaveBeenCalledWith('reservation-1');

    expect(
      await screen.findByText('Prevzem potrjen!')
    ).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', {
        name: 'Naslednji prevzem',
      })
    );

    expect(
      screen.getByLabelText('Prevzemna koda')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Prevzem potrjen!')
    ).toBeNull();
  });

  it('ob neveljavni kodi prikaže obvestilo in ne omogoči potrditve', async () => {
    const user = userEvent.setup();

    mockRepository.verify.mockRejectedValue(
      new Error('INVALID_CODE')
    );

    await renderPickup();

    await user.type(
      screen.getByLabelText('Prevzemna koda'),
      'BD-INVALID'
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Preveri kodo',
      })
    );

    expect(
      await screen.findByText(
        'Koda ni veljavna za izbrano podjetje. Preveri kodo in poskusi znova.'
      )
    ).toBeOnTheScreen();

    expect(
      screen.queryByRole('button', {
        name: 'Potrdi prevzem',
      })
    ).toBeNull();

    expect(
      mockRepository.confirm
    ).not.toHaveBeenCalled();
  });

  it('pri že prevzeti rezervaciji prepreči ponovno potrditev', async () => {
    const user = userEvent.setup();

    mockRepository.verify.mockResolvedValue({
      ...reservation,
      status: 'COMPLETED',
      canConfirm: false,
      completedAt: '2027-01-05T08:30:00Z',
    });

    await renderPickup();

    await user.type(
      screen.getByLabelText('Prevzemna koda'),
      'BD-TEST01'
    );

    await user.press(
      screen.getByRole('button', {
        name: 'Preveri kodo',
      })
    );

    expect(
      await screen.findByText(
        'Prevzem te rezervacije je že potrjen.'
      )
    ).toBeOnTheScreen();

    expect(
      screen.queryByRole('button', {
        name: 'Potrdi prevzem',
      })
    ).toBeNull();

    expect(
      mockRepository.confirm
    ).not.toHaveBeenCalled();
  });

  it('skenirano QR-kodo preda v preverjanje in zapre kamero', async () => {
    const user = userEvent.setup();

    await renderPickup();

    await user.press(
      screen.getByRole('button', {
        name: 'Začni skeniranje',
      })
    );

    await user.press(
      await screen.findByRole('button', {
        name: 'Simuliraj skeniranje',
      })
    );

    expect(
      mockRepository.verify
    ).toHaveBeenCalledWith(
      'BDQR-test-token',
      'business-1'
    );

    expect(
      mockRepository.verify
    ).toHaveBeenCalledTimes(1);

    expect(
      await screen.findByText('Veljavna rezervacija')
    ).toBeOnTheScreen();

    expect(
      screen.queryByRole('button', {
        name: 'Simuliraj skeniranje',
      })
    ).toBeNull();

    expect(
      mockRepository.confirm
    ).not.toHaveBeenCalled();
  });
});