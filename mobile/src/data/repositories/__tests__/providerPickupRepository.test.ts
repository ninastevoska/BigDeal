import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { supabase } from '@/data/supabase/client';

import {
  providerPickupRepository,
  getPickupErrorMessage,
} from '../providerPickupRepository';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    rpc: jest.fn(),
  },
}));

type MockResponse = {
  data: unknown;
  error: unknown;
};

const mockRpc = supabase.rpc as unknown as jest.Mock<
  (...args: unknown[]) => Promise<MockResponse>
>;

const pickupRow = {
  reservation_id: 'reservation-1',
  reservation_code: 'BD-TEST01',
  status: 'CONFIRMED',
  can_confirm: true,

  offer_id: 'offer-1',
  offer_title: 'Zajtrkovalni paket',

  business_id: 'business-1',
  location_id: 'location-1',

  customer_first_name: 'Ana',
  customer_last_name: 'Novak',

  quantity: 2,
  unit_price: 4.5,
  original_unit_price: 7.5,
  total_price: 9,

  pickup_starts_at: '2027-01-05T08:00:00Z',
  pickup_ends_at: '2027-01-05T10:00:00Z',
  completed_at: null,
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('providerPickupRepository', () => {
  it('preveri kodo in pravilno pretvori podatke rezervacije', async () => {
    mockRpc.mockResolvedValue({
      data: [pickupRow],
      error: null,
    });

    const reservation =
      await providerPickupRepository.verify(
        ' BD-TEST01 ',
        'business-1'
      );

    expect(mockRpc).toHaveBeenCalledWith(
      'verify_pickup',
      {
        p_code: 'BD-TEST01',
      }
    );

    expect(reservation).toMatchObject({
      id: 'reservation-1',
      reservationCode: 'BD-TEST01',
      status: 'CONFIRMED',
      canConfirm: true,
      businessId: 'business-1',
      customerFirstName: 'Ana',
      customerLastName: 'Novak',
      offerTitle: 'Zajtrkovalni paket',
      quantity: 2,
      totalPrice: 9,
      completedAt: null,
    });
  });

  it('zavrne rezervacijo drugega podjetja', async () => {
    mockRpc.mockResolvedValue({
      data: [pickupRow],
      error: null,
    });

    await expect(
      providerPickupRepository.verify(
        'BD-TEST01',
        'business-2'
      )
    ).rejects.toThrow('INVALID_CODE');
  });

  it('ne pošlje zahteve za prazno kodo', async () => {
    await expect(
      providerPickupRepository.verify(
        '   ',
        'business-1'
      )
    ).rejects.toThrow('INVALID_CODE');

    expect(mockRpc).not.toHaveBeenCalled();
  });

  it('potrdi prevzem z ustreznim RPC klicem', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      providerPickupRepository.confirm('reservation-1')
    ).resolves.toBeUndefined();

    expect(mockRpc).toHaveBeenCalledWith(
      'confirm_pickup',
      {
        p_reservation_id: 'reservation-1',
      }
    );
  });

  it('ustrezno obravnava zavrnitev ponovnega prevzema', async () => {
    const error = {
      message: 'RESERVATION_NOT_ACTIVE',
      details: 'COMPLETED',
    };

    mockRpc.mockResolvedValue({
      data: null,
      error,
    });

    await expect(
      providerPickupRepository.confirm('reservation-1')
    ).rejects.toEqual(error);

    expect(getPickupErrorMessage(error)).toBe(
      'Prevzem te rezervacije je že potrjen.'
    );
  });
});