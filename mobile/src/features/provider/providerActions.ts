import type { ProviderBusiness } from '@/data/repositories/providerRepository';

export type ProviderActionKey =
  | 'scanQr'
  | 'publishOffer'
  | 'todayPickups'
  | 'manageOffers'
  | 'reservations'
  | 'statistics'
  | 'team'
  | 'business';

export type ProviderAction = {
  key: ProviderActionKey;
  label: string;
  icon: string;
};

export type ProviderActions = {
  primary: ProviderAction[];
  secondary: ProviderAction[];
};

// Začetni zaslon prikaže samo dejanja, za katera ima uporabnik pooblastilo.
// Gumbi so samo bližnjice: pravice vedno preveri tudi zaledni sistem.
export function buildProviderActions(business: ProviderBusiness): ProviderActions {
  const { permissions } = business;
  const primary: ProviderAction[] = [];
  const secondary: ProviderAction[] = [];

  if (permissions.canConfirmPickups) {
    primary.push({ key: 'scanQr', label: 'Skeniraj QR-kodo', icon: '📷' });
  }

  if (permissions.canManageOffers) {
    primary.push({ key: 'publishOffer', label: 'Objavi ponudbo', icon: '➕' });
  }

  if (permissions.canConfirmPickups || permissions.canManageReservations) {
    secondary.push({ key: 'todayPickups', label: 'Današnji prevzemi', icon: '📅' });
  }

  if (permissions.canManageOffers) {
    secondary.push({ key: 'manageOffers', label: 'Upravljaj ponudbe', icon: '🏷️' });
  }

  if (permissions.canManageReservations) {
    secondary.push({ key: 'reservations', label: 'Pregled rezervacij', icon: '📋' });
  }

  if (permissions.canViewStatistics) {
    secondary.push({ key: 'statistics', label: 'Poslovni pregled', icon: '📊' });
  }

  if (permissions.canManageTeam) {
    secondary.push({ key: 'team', label: 'Upravljaj ekipo', icon: '👥' });
  }

  if (business.role === 'OWNER') {
    secondary.push({ key: 'business', label: 'Podatki podjetja', icon: '🏬' });
  }

  return { primary, secondary };
}