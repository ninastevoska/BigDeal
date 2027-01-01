import { supabase } from '@/data/supabase/client';

import type {
  Database,
} from '@/data/supabase/database.types';

type PickupRow =
  Database['public']['Functions']['verify_pickup']['Returns'][number];

export type PickupStatus =
  Database['public']['Enums']['reservation_status'];

// Podatki rezervacije, ki jih zaposleni potrebuje pri prevzemu.
export type PickupReservation = {
  id: string;
  reservationCode: string;
  status: PickupStatus;
  canConfirm: boolean;

  offerId: string;
  offerTitle: string;

  businessId: string;
  locationId: string;

  customerFirstName: string | null;
  customerLastName: string | null;

  quantity: number;
  unitPrice: number;
  originalUnitPrice: number;
  totalPrice: number;

  pickupStartsAt: string;
  pickupEndsAt: string;
  completedAt: string | null;
};

// Pretvorba podatkov zalednega sistema za uporabniški vmesnik.
function mapPickupReservation(
  row: PickupRow
): PickupReservation {
  return {
    id: row.reservation_id,
    reservationCode: row.reservation_code,
    status: row.status,
    canConfirm: row.can_confirm,

    offerId: row.offer_id,
    offerTitle: row.offer_title,

    businessId: row.business_id,
    locationId: row.location_id,

    customerFirstName: row.customer_first_name ?? null,
    customerLastName: row.customer_last_name ?? null,

    quantity: row.quantity,
    unitPrice: row.unit_price,
    originalUnitPrice: row.original_unit_price,
    totalPrice: row.total_price,

    pickupStartsAt: row.pickup_starts_at,
    pickupEndsAt: row.pickup_ends_at,
    completedAt: row.completed_at ?? null,
  };
}

// Tehnične kode napak pretvorimo v razumljiva sporočila.
export function getPickupErrorMessage(
  error: unknown
): string {
  const apiError = error as {
    message?: string;
    details?: string | null;
  } | null;

  switch (apiError?.message) {
    case 'NOT_AUTHENTICATED':
      return 'Za preverjanje prevzema se moraš prijaviti.';

    case 'FORBIDDEN':
      return 'Za potrditev prevzema nimaš dovoljenja.';

    case 'INVALID_CODE':
      return 'Koda ni veljavna za izbrano podjetje. Preveri kodo in poskusi znova.';

    case 'QR_CODE_EXPIRED':
      return 'QR-koda ni več veljavna. Kupec naj ponovno odpre svojo rezervacijo.';

    case 'RESERVATION_NOT_FOUND':
      return 'Rezervacije ni bilo mogoče najti.';

    case 'RESERVATION_EXPIRED':
      return 'Rezervacija je potekla.';

    case 'RESERVATION_NOT_ACTIVE':
      if (apiError?.details === 'COMPLETED') {
        return 'Prevzem te rezervacije je že potrjen.';
      }

      return 'Rezervacija ni več aktivna.';

    default:
      return 'Prevzema trenutno ni mogoče obdelati. Poskusi znova.';
  }
}

export const providerPickupRepository = {
  // Preverjanje QR-kode ali ročno vnesene prevzemne kode.
  // Samo preverjanje še ne spremeni statusa rezervacije.
  async verify(
    code: string,
    businessId: string
  ): Promise<PickupReservation> {
    const normalizedCode = code.trim();

    if (!normalizedCode) {
      throw new Error('INVALID_CODE');
    }

    const { data, error } = await supabase.rpc(
      'verify_pickup',
      {
        p_code: normalizedCode,
      }
    );

    if (error) throw error;

    const reservation = data?.[0];

    // Rezervacija mora pripadati trenutno izbranemu podjetju.
    if (!reservation || reservation.business_id !== businessId) {
      throw new Error('INVALID_CODE');
    }

    return mapPickupReservation(reservation);
  },

  // Zaledni sistem ponovno preveri pravice in status rezervacije,
  // potrdi prevzem ter transakcijsko posodobi zalogo.
  async confirm(
    reservationId: string
  ): Promise<void> {
    const { error } = await supabase.rpc(
      'confirm_pickup',
      {
        p_reservation_id: reservationId,
      }
    );

    if (error) throw error;
  },
};