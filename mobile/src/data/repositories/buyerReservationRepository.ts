import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';

import { getSignedOfferImageUrls } from './offerImageRepository';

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

// Podatki za pregled lastnih rezervacij brez prevzemnega žetona.
export type MyReservation = Omit<BuyerReservation, 'qrToken'> & {
  offerId: string;
  offerTitle: string;
  imageUrl: string | null;

  businessId: string;
  businessName: string;

  locationId: string;
  locationName: string;
  streetAddress: string;
  city: string;
  latitude: number | null;
  longitude: number | null;

  originalUnitPrice: number;
  savings: number;
  currency: string;

  canCancel: boolean;
  createdAt: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
  completedAt: string | null;
};

export type ReservationQr = {
  reservationCode: string;
  qrToken: string;
  expiresAt: string;
};

type ReservationRow =
  Database['public']['Functions']['create_reservation']['Returns'][number];

type MyReservationRow =
  Database['public']['Functions']['get_my_reservations']['Returns'][number];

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

// Pretvorba podatkov lastne rezervacije v obliko za uporabniški vmesnik.
function mapMyReservation(
  row: MyReservationRow,
  imageUrls: Map<string, string>
): MyReservation {
  return {
    id: row.reservation_id,
    reservationCode: row.reservation_code,
    status: row.status,

    offerId: row.offer_id,
    offerTitle: row.offer_title,
    imageUrl: row.offer_image_path
      ? imageUrls.get(row.offer_image_path) ?? null
      : null,

    businessId: row.business_id,
    businessName: row.business_name,

    locationId: row.location_id,
    locationName: row.location_name,
    streetAddress: row.street_address,
    city: row.city,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,

    quantity: row.quantity,
    unitPrice: row.unit_price,
    originalUnitPrice: row.original_unit_price,
    totalPrice: row.total_price,
    savings: row.savings,
    currency: row.currency,

    pickupStartsAt: row.pickup_starts_at,
    pickupEndsAt: row.pickup_ends_at,
    expiresAt: row.expires_at,

    canCancel: row.can_cancel,
    createdAt: row.created_at,
    cancelledAt: row.cancelled_at ?? null,
    cancellationReason: row.cancellation_reason ?? null,
    completedAt: row.completed_at ?? null,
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

    case 'CANCELLATION_WINDOW_CLOSED':
      return 'Rezervacije po začetku termina prevzema ni več mogoče preklicati.';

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

  // Pridobi aktivne in pretekle rezervacije prijavljenega uporabnika.
  async getMyReservations(): Promise<MyReservation[]> {
    const { data, error } = await supabase.rpc(
      'get_my_reservations'
    );

    if (error) throw error;

    const reservations = data ?? [];

    // Fotografije pridobimo skupaj, da zmanjšamo število zahtev.
    const imagePaths = reservations
      .map(reservation => reservation.offer_image_path)
      .filter((path): path is string => Boolean(path));

    // Napaka pri fotografijah ne prepreči prikaza rezervacij.
    const imageUrls = await getSignedOfferImageUrls(imagePaths)
      .catch(() => new Map<string, string>());

    return reservations.map(reservation =>
      mapMyReservation(reservation, imageUrls)
    );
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

  // Preklic in sprostitev zaloge transakcijsko izvede zaledni sistem.
  async cancelReservation(reservationId: string): Promise<void> {
    const { error } = await supabase.rpc(
      'cancel_reservation',
      {
        p_reservation_id: reservationId,
      }
    );

    if (error) throw error;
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