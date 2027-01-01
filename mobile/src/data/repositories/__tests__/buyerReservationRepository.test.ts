import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { supabase } from '@/data/supabase/client';

import {
  getSignedOfferImageUrls,
} from '../offerImageRepository';

import {
  buyerReservationRepository,
  getReservationErrorMessage,
} from '../buyerReservationRepository';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    rpc: jest.fn(),
  },
}));

jest.mock('../offerImageRepository', () => ({
  getSignedOfferImageUrls: jest.fn(),
}));

type MockResponse = {
  data: unknown;
  error: unknown;
};

const mockRpc = supabase.rpc as unknown as jest.Mock<
  (...args: unknown[]) => Promise<MockResponse>
>;

const mockImages = jest.mocked(getSignedOfferImageUrls);

const reservationRow = {
  reservation_id: 'reservation-1',
  reservation_code: 'BD-TEST01',
  status: 'CONFIRMED',

  offer_id: 'offer-1',
  offer_title: 'Zajtrkovalni paket',
  offer_image_path: 'offers/breakfast.jpg',

  business_id: 'business-1',
  business_name: 'Pekarna Zlato Zrno',

  location_id: 'location-1',
  location_name: 'Pekarna Maribor',
  street_address: 'Glavni trg 5',
  city: 'Maribor',
  latitude: 46.5547,
  longitude: 15.6459,

  quantity: 2,
  unit_price: 4.5,
  original_unit_price: 7.5,
  total_price: 9,
  savings: 6,
  currency: 'EUR',

  pickup_starts_at: '2027-01-05T08:00:00Z',
  pickup_ends_at: '2027-01-05T10:00:00Z',
  expires_at: '2027-01-05T10:15:00Z',

  can_cancel: true,
  created_at: '2027-01-01T08:00:00Z',
  cancelled_at: null,
  cancellation_reason: null,
  completed_at: null,
};

beforeEach(() => {
  jest.resetAllMocks();

  mockImages.mockResolvedValue(
    new Map([
      [
        'offers/breakfast.jpg',
        'https://storage.test/breakfast.jpg',
      ],
    ])
  );
});

describe('buyerReservationRepository', () => {
  it('pridobi in pravilno pretvori lastne rezervacije', async () => {
    mockRpc.mockResolvedValue({
      data: [reservationRow],
      error: null,
    });

    const reservations =
      await buyerReservationRepository.getMyReservations();

    expect(mockRpc).toHaveBeenCalledWith(
      'get_my_reservations'
    );

    expect(mockImages).toHaveBeenCalledWith([
      'offers/breakfast.jpg',
    ]);

    expect(reservations).toHaveLength(1);

    expect(reservations[0]).toMatchObject({
      id: 'reservation-1',
      reservationCode: 'BD-TEST01',
      offerId: 'offer-1',
      offerTitle: 'Zajtrkovalni paket',
      imageUrl: 'https://storage.test/breakfast.jpg',
      status: 'CONFIRMED',
      businessName: 'Pekarna Zlato Zrno',
      quantity: 2,
      totalPrice: 9,
      canCancel: true,
      cancelledAt: null,
    });

    expect(reservations[0]).not.toHaveProperty('qrToken');
  });

  it('prikaže rezervacije tudi ob napaki pri fotografijah', async () => {
    mockRpc.mockResolvedValue({
      data: [reservationRow],
      error: null,
    });

    mockImages.mockRejectedValue(
      new Error('Storage unavailable')
    );

    const reservations =
      await buyerReservationRepository.getMyReservations();

    expect(reservations).toHaveLength(1);
    expect(reservations[0].id).toBe('reservation-1');
    expect(reservations[0].imageUrl).toBeNull();
  });

  it('prekliče rezervacijo z ustreznim RPC klicem', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      buyerReservationRepository.cancelReservation(
        'reservation-1'
      )
    ).resolves.toBeUndefined();

    expect(mockRpc).toHaveBeenCalledWith(
      'cancel_reservation',
      {
        p_reservation_id: 'reservation-1',
      }
    );
  });

  it('ustrezno obravnava nedovoljen preklic rezervacije', async () => {
    const error = {
      message: 'CANCELLATION_WINDOW_CLOSED',
    };

    mockRpc.mockResolvedValue({
      data: null,
      error,
    });

    await expect(
      buyerReservationRepository.cancelReservation(
        'reservation-1'
      )
    ).rejects.toEqual(error);

    expect(getReservationErrorMessage(error)).toBe(
      'Rezervacije po začetku termina prevzema ni več mogoče preklicati.'
    );
  });
});