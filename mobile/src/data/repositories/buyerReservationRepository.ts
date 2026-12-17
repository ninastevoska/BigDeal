
import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';

export type BuyerReservationStatus =
  Database['public']['Enums']['reservation_status'];

export type CreateBuyerReservationInput = {
  offerId: string;
  pickupSlotId: string;
  quantity: number;
  idempotencyKey: string;
};

export type BuyerReservation = {
  id: string;
  reservationCode: string;
  qrToken: string | null;
  status: BuyerReservationStatus;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  pickupStartsAt: string;
  pickupEndsAt: string;
  expiresAt: string;
};

export type ReservationQr = {
  reservationCode: string;
  qrToken: string;
  expiresAt: string;
};

type ReservationRow =
  Database['public']['Functions']['create_reservation']['Returns'][number];

function mapReservation(row: ReservationRow): BuyerReservation {
  return {
    id: row.reservation_id,
    reservationCode: row.reservation_code,
    qrToken: row.qr_token ?? null,
    status: row.status,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    totalPrice: row.total_price,
    pickupStartsAt: row.pickup_starts_at,
    pickupEndsAt: row.pickup_ends_at,
    expiresAt: row.expires_at,
  };
}

// Zaledne kode napak pretvorimo v uporabniku razumljiva sporočila.
export function getReservationErrorMessage(error: unknown): string {
  const apiError = error as {
    message?: string;
    details?: string | null;
  } | null;

  const message = apiError?.message;
  const details = apiError?.details?.trim();

  switch (message) {
    case 'NOT_AUTHENTICATED':
      return 'Za rezervacijo se moraš prijaviti.';

    case 'FORBIDDEN':
      return 'Za to dejanje nimaš dovoljenja.';

    case 'OFFER_NOT_AVAILABLE':
      return 'Ponudba ni več na voljo.';

    case 'OFFER_NOT_RESERVABLE':
      return 'Te ponudbe ni mogoče rezervirati.';

    case 'PICKUP_SLOT_NOT_AVAILABLE':
      return 'Izbrani termin ni več na voljo.';

    case 'PICKUP_SLOT_FULL':
      return 'Izbrani termin je zaseden. Izberi drug termin.';

    case 'INSUFFICIENT_STOCK':
      return details
        ? `Na voljo je samo še ${details} kosov.`
        : 'Na voljo ni dovolj izdelkov.';

    case 'QUANTITY_LIMIT_EXCEEDED':
      return details
        ? `Rezerviraš lahko največ še ${details} kosov.`
        : 'Presežena je dovoljena količina na kupca.';

    case 'INVALID_QUANTITY':
      return 'Izbrana količina ni veljavna.';

    case 'VALIDATION_ERROR':
      return 'Preveri podatke rezervacije.';

    case 'RESERVATION_NOT_FOUND':
      return 'Rezervacija ne obstaja.';

    case 'RESERVATION_NOT_ACTIVE':
      return 'Rezervacija ni več aktivna.';

    case 'RESERVATION_EXPIRED':
      return 'Rezervacija je potekla.';

    default:
      return 'Pri obdelavi rezervacije je prišlo do napake. Poskusi znova.';
  }
}

export const buyerReservationRepository = {
  // Rezervacijo, zalogo in prevzemni žeton upravlja zaledni sistem.
  async create(
    input: CreateBuyerReservationInput
  ): Promise<BuyerReservation> {
    const { data, error } = await supabase.rpc(
      'create_reservation',
      {
        p_offer_id: input.offerId,
        p_pickup_slot_id: input.pickupSlotId,
        p_quantity: input.quantity,
        p_idempotency_key: input.idempotencyKey,
      }
    );

    if (error) throw error;

    const reservation = data?.[0];

    if (!reservation) {
      throw new Error('RESERVATION_NOT_FOUND');
    }

    return mapReservation(reservation);
  },

  // Ob ponovnem odprtju rezervacije pridobimo nov prevzemni žeton.
  async getQr(reservationId: string): Promise<ReservationQr> {
    const { data, error } = await supabase.rpc(
      'get_reservation_qr',
      {
        p_reservation_id: reservationId,
      }
    );

    if (error) throw error;

    const reservation = data?.[0];

    if (!reservation) {
      throw new Error('RESERVATION_NOT_FOUND');
    }

    return {
      reservationCode: reservation.reservation_code,
      qrToken: reservation.qr_token,
      expiresAt: reservation.expires_at,
    };
  },

  // Pri omejitvi na kupca upoštevamo potrjene in prevzete rezervacije.
  async getReservedQuantity(offerId: string): Promise<number> {
    const { data, error } = await supabase.rpc(
      'get_my_reservations'
    );

    if (error) throw error;

    return (data ?? [])
      .filter(
        reservation =>
          reservation.offer_id === offerId &&
          (
            reservation.status === 'CONFIRMED' ||
            reservation.status === 'COMPLETED'
          )
      )
      .reduce(
        (total, reservation) => total + reservation.quantity,
        0
      );
  },
};
