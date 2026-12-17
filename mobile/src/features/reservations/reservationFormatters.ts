
const PICKUP_TIME_ZONE = 'Europe/Ljubljana';

export function formatPrice(
  price: number,
  currency = 'EUR'
): string {
  return new Intl.NumberFormat('sl-SI', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

export function formatQuantity(quantity: number): string {
  const remainder = quantity % 100;

  if (remainder === 1) return `${quantity} kos`;
  if (remainder === 2) return `${quantity} kosa`;

  if (remainder === 3 || remainder === 4) {
    return `${quantity} kosi`;
  }

  return `${quantity} kosov`;
}

export function formatPickupDate(date: string): string {
  return new Intl.DateTimeFormat('sl-SI', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: PICKUP_TIME_ZONE,
  }).format(new Date(date));
}

export function formatPickupTime(date: string): string {
  return new Intl.DateTimeFormat('sl-SI', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: PICKUP_TIME_ZONE,
  }).format(new Date(date));
}

// Ključ uporabimo za združevanje terminov istega dne.
export function getPickupDateKey(date: string): string {
  const parts = new Intl.DateTimeFormat('sl-SI', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: PICKUP_TIME_ZONE,
  }).formatToParts(new Date(date));

  const year = parts.find(part => part.type === 'year')?.value;
  const month = parts.find(part => part.type === 'month')?.value;
  const day = parts.find(part => part.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

export function formatPickupInterval(
  startsAt: string,
  endsAt: string
): string {
  if (getPickupDateKey(startsAt) === getPickupDateKey(endsAt)) {
    return `${formatPickupTime(startsAt)}–${formatPickupTime(endsAt)}`;
  }

  return (
    `${formatPickupDate(startsAt)}, ${formatPickupTime(startsAt)} – ` +
    `${formatPickupDate(endsAt)}, ${formatPickupTime(endsAt)}`
  );
}

export function formatPickupDateTime(
  startsAt: string,
  endsAt: string
): string {
  if (getPickupDateKey(startsAt) !== getPickupDateKey(endsAt)) {
    return formatPickupInterval(startsAt, endsAt);
  }

  return (
    `${formatPickupDate(startsAt)}, ` +
    formatPickupInterval(startsAt, endsAt)
  );
}
