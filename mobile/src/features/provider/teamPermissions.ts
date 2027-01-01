import type { ProviderPermissions } from '@/data/repositories/providerRepository';

export type TeamPermissionKey = keyof ProviderPermissions;

type TeamPermissionDefinition = {
  key: TeamPermissionKey;
  label: string;
  description: string;
};

export const teamPermissions: TeamPermissionDefinition[] = [
  {
    key: 'canConfirmPickups',
    label: 'Potrjevanje prevzemov',
    description: 'Skeniranje QR-kod in potrditev prevzema.',
  },
  {
    key: 'canManageOffers',
    label: 'Upravljanje ponudb',
    description: 'Objava, urejanje ponudb in upravljanje zaloge.',
  },
  {
    key: 'canManageReservations',
    label: 'Upravljanje rezervacij',
    description: 'Pregled in upravljanje rezervacij kupcev.',
  },
  {
    key: 'canViewStatistics',
    label: 'Poslovna statistika',
    description: 'Pregled poslovnih rezultatov podjetja.',
  },
  {
    key: 'canManageTeam',
    label: 'Upravljanje ekipe',
    description: 'Povabila, člani ekipe in njihova pooblastila.',
  },
  {
    key: 'canViewAuditLogs',
    label: 'Zgodovina poslovnih dejanj',
    description: 'Pregled evidence poslovnih aktivnosti.',
  },
];

// Privzeta pooblastila novega zaposlenega.
// Potrjevanje prevzemov je omogočeno samo,
// če ima to pooblastilo tudi pošiljatelj povabila.
export function getDefaultTeamPermissions(
  allowedPermissions: ProviderPermissions
): ProviderPermissions {
  return {
    canConfirmPickups: allowedPermissions.canConfirmPickups,
    canManageOffers: false,
    canManageReservations: false,
    canViewStatistics: false,
    canManageTeam: false,
    canViewAuditLogs: false,
  };
}

export function getEnabledTeamPermissions(
  permissions: ProviderPermissions
): TeamPermissionDefinition[] {
  return teamPermissions.filter(
    permission => permissions[permission.key]
  );
}

// Preveri, ali lahko upravljavec dodeli zahtevana pooblastila.
export function canGrantTeamPermissions(
  allowedPermissions: ProviderPermissions,
  requestedPermissions: ProviderPermissions
): boolean {
  return teamPermissions.every(
    permission =>
      !requestedPermissions[permission.key] ||
      allowedPermissions[permission.key]
  );
}