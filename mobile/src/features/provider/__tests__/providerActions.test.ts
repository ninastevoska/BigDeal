import { describe, expect, it } from '@jest/globals';

import type {
  ProviderBusiness,
  ProviderPermissions,
} from '@/data/repositories/providerRepository';

import { buildProviderActions } from '../providerActions';

const noPermissions: ProviderPermissions = {
  canManageOffers: false,
  canManageReservations: false,
  canConfirmPickups: false,
  canViewStatistics: false,
  canManageTeam: false,
  canViewAuditLogs: false,
};

function createBusiness(overrides: Partial<ProviderBusiness> = {}): ProviderBusiness {
  return {
    id: 'business-1',
    name: 'Pekarna Sonce',
    logoPath: null,
    verificationStatus: 'VERIFIED',
    rejectionReason: null,
    isActive: true,
    role: 'EMPLOYEE',
    locationId: 'location-1',
    locationName: 'Pekarna Sonce Center',
    permissions: noPermissions,
    ...overrides,
  };
}

function keys(actions: { key: string }[]) {
  return actions.map((action) => action.key);
}

describe('buildProviderActions', () => {
  it('blagajniku pokaže skeniranje in današnje prevzeme', () => {
    const actions = buildProviderActions(
      createBusiness({
        permissions: { ...noPermissions, canConfirmPickups: true },
      })
    );

    expect(keys(actions.primary)).toEqual(['scanQr']);
    expect(keys(actions.secondary)).toEqual(['todayPickups']);
  });

  it('zaposlenemu za marketing pokaže objavo in upravljanje ponudb', () => {
    const actions = buildProviderActions(
      createBusiness({
        permissions: { ...noPermissions, canManageOffers: true },
      })
    );

    expect(keys(actions.primary)).toEqual(['publishOffer']);
    expect(keys(actions.secondary)).toEqual(['manageOffers']);
  });

  it('lastniku pokaže vsa dejanja', () => {
    const actions = buildProviderActions(
      createBusiness({
        role: 'OWNER',
        permissions: {
          canManageOffers: true,
          canManageReservations: true,
          canConfirmPickups: true,
          canViewStatistics: true,
          canManageTeam: true,
          canViewAuditLogs: true,
        },
      })
    );

    expect(keys(actions.primary)).toEqual(['scanQr', 'publishOffer']);
    expect(keys(actions.secondary)).toEqual([
      'todayPickups',
      'manageOffers',
      'reservations',
      'statistics',
      'team',
      'business',
    ]);
  });

  it('brez pooblastil ne pokaže nobenega poslovnega dejanja', () => {
    const actions = buildProviderActions(createBusiness());

    expect(actions.primary).toHaveLength(0);
    expect(actions.secondary).toHaveLength(0);
  });

  it('podatke podjetja pokaže samo lastniku', () => {
    const allPermissions: ProviderPermissions = {
      canManageOffers: true,
      canManageReservations: true,
      canConfirmPickups: true,
      canViewStatistics: true,
      canManageTeam: true,
      canViewAuditLogs: true,
    };

    const employee = buildProviderActions(createBusiness({ permissions: allPermissions }));
    const owner = buildProviderActions(
      createBusiness({ role: 'OWNER', permissions: allPermissions })
    );

    expect(keys(employee.secondary)).not.toContain('business');
    expect(keys(owner.secondary)).toContain('business');
  });

  it('današnje prevzeme pokaže tudi upravljavcu rezervacij brez skeniranja', () => {
    const actions = buildProviderActions(
      createBusiness({
        permissions: { ...noPermissions, canManageReservations: true },
      })
    );

    expect(keys(actions.primary)).toEqual([]);
    expect(keys(actions.secondary)).toEqual(['todayPickups', 'reservations']);
  });
});