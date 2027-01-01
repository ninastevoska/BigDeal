import { supabase } from '@/data/supabase/client';

// Rezervacije podjetja za zaslon »Prevzemi« (get_business_reservations).
// Zaledni sistem preveri, da ima uporabnik pravico do prevzemov ali
// rezervacij, in pred vrnitvijo označi potekle rezervacije.

export type ProviderReservationStatus =
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CANCELLED_BY_PROVIDER'
  | 'EXPIRED';

export type ProviderReservation = {
  id: string;
  code: string;
  status: ProviderReservationStatus;
  quantity: number;
  totalPrice: number;
  offerTitle: string;
  customerName: string;
  pickupStartsAt: string;
  pickupEndsAt: string;
  completedAt: string | null;
  cancellationReason: string | null;
};

type ReservationRow = {
  reservation_id: string;
  reservation_code: string;
  status: ProviderReservationStatus;
  quantity: number;
  total_price: number;
  offer_title: string;
  customer_first_name: string | null;
  customer_last_name: string | null;
  pickup_starts_at: string;
  pickup_ends_at: string;
  completed_at: string | null;
  cancellation_reason: string | null;
};

// Ponudnik vidi ime in začetnico priimka, kar zadošča za prevzem.
export function formatCustomerName(first: string | null, last: string | null): string {
  const firstName = (first ?? '').trim();
  const lastInitial = (last ?? '').trim().charAt(0);

  if (!firstName && !lastInitial) return 'Kupec';

  return lastInitial ? `${firstName} ${lastInitial}.`.trim() : firstName;
}

export function startOfDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

export const providerReservationsRepository = {
  // Današnji in vsi prihodnji prevzemi, tudi že prevzeti in preklicani.
  async getPickups(businessId: string, now: Date = new Date()): Promise<ProviderReservation[]> {
    const { data, error } = await supabase.rpc('get_business_reservations', {
      p_business_id: businessId,
      p_from: startOfDay(now).toISOString(),
    });

    if (error) throw error;

    return ((data ?? []) as ReservationRow[]).map((row) => ({
      id: row.reservation_id,
      code: row.reservation_code,
      status: row.status,
      quantity: row.quantity,
      totalPrice: Number(row.total_price),
      offerTitle: row.offer_title,
      customerName: formatCustomerName(row.customer_first_name, row.customer_last_name),
      pickupStartsAt: row.pickup_starts_at,
      pickupEndsAt: row.pickup_ends_at,
      completedAt: row.completed_at,
      cancellationReason: row.cancellation_reason,
    }));
  },
};

export type PickupDay = {
  key: string;
  label: string;
  reservations: ProviderReservation[];
};

export type PickupOverview = {
  today: {
    waiting: ProviderReservation[];
    completed: ProviderReservation[];
    other: ProviderReservation[];
  };
  upcoming: PickupDay[];
  upcomingCancelled: number;
};

const WEEKDAYS = ['Nedelja', 'Ponedeljek', 'Torek', 'Sreda', 'Četrtek', 'Petek', 'Sobota'];

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function formatPickupDay(date: Date, now: Date): string {
  const tomorrow = startOfDay(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const prefix = dayKey(date) === dayKey(tomorrow) ? 'Jutri' : WEEKDAYS[date.getDay()];

  return `${prefix}, ${date.getDate()}. ${date.getMonth() + 1}.`;
}

// Razdeli rezervacije na današnje (čaka, prevzeto, ostalo) in prihodnje
// po dnevih. Preklicane prihodnje rezervacije samo preštejemo.
export function groupPickups(reservations: ProviderReservation[], now: Date = new Date()): PickupOverview {
  const todayStart = startOfDay(now);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const overview: PickupOverview = {
    today: { waiting: [], completed: [], other: [] },
    upcoming: [],
    upcomingCancelled: 0,
  };
  const days = new Map<string, PickupDay>();

  const sorted = [...reservations].sort(
    (a, b) => new Date(a.pickupStartsAt).getTime() - new Date(b.pickupStartsAt).getTime()
  );

  for (const reservation of sorted) {
    const starts = new Date(reservation.pickupStartsAt);

    if (starts < tomorrowStart) {
      if (reservation.status === 'CONFIRMED') overview.today.waiting.push(reservation);
      else if (reservation.status === 'COMPLETED') overview.today.completed.push(reservation);
      else overview.today.other.push(reservation);
      continue;
    }

    if (reservation.status !== 'CONFIRMED' && reservation.status !== 'COMPLETED') {
      overview.upcomingCancelled += 1;
      continue;
    }

    const key = dayKey(starts);
    let day = days.get(key);

    if (!day) {
      day = { key, label: formatPickupDay(starts, now), reservations: [] };
      days.set(key, day);
      overview.upcoming.push(day);
    }

    day.reservations.push(reservation);
  }

  // Prevzete prikažemo od zadnje proti prvi.
  overview.today.completed.sort(
    (a, b) => new Date(b.completedAt ?? 0).getTime() - new Date(a.completedAt ?? 0).getTime()
  );

  return overview;
}
