import { describe, expect, it } from '@jest/globals';

import type { ProviderBusiness } from '@/data/repositories/providerRepository';

import {
  getBusinessNotice,
  getRoleLabel,
  getVerificationLabel,
} from '../providerLabels';

function createBusiness(overrides: Partial<ProviderBusiness> = {}): ProviderBusiness {
  return {
    id: 'business-1',
    name: 'Pekarna Sonce',
    logoPath: null,
    verificationStatus: 'VERIFIED',
    rejectionReason: null,
    isActive: true,
    role: 'OWNER',
    locationId: null,
    locationName: null,
    permissions: {
      canManageOffers: true,
      canManageReservations: true,
      canConfirmPickups: true,
      canViewStatistics: true,
      canManageTeam: true,
      canViewAuditLogs: true,
    },
    ...overrides,
  };
}

describe('providerLabels', () => {
  it('prevede vloge v slovenščino', () => {
    expect(getRoleLabel('OWNER')).toBe('Lastnik');
    expect(getRoleLabel('EMPLOYEE')).toBe('Zaposleni');
  });

  it('prevede statuse preverjanja v slovenščino', () => {
    expect(getVerificationLabel('VERIFIED')).toBe('Potrjeno');
    expect(getVerificationLabel('PENDING')).toBe('Čaka na potrditev');
    expect(getVerificationLabel('REJECTED')).toBe('Zavrnjeno');
  });

  it('za potrjeno in aktivno podjetje ne prikaže obvestila', () => {
    expect(getBusinessNotice(createBusiness())).toBeNull();
  });

  it('opozori, da podjetje čaka na potrditev', () => {
    const notice = getBusinessNotice(createBusiness({ verificationStatus: 'PENDING' }));

    expect(notice?.tone).toBe('warning');
    expect(notice?.text).toContain('čaka na potrditev');
  });

  it('pri zavrnitvi prikaže razlog', () => {
    const notice = getBusinessNotice(
      createBusiness({
        verificationStatus: 'REJECTED',
        rejectionReason: 'Manjka davčna številka.',
      })
    );

    expect(notice?.tone).toBe('error');
    expect(notice?.text).toContain('Manjka davčna številka.');
  });

  it('pri zavrnitvi brez razloga prikaže splošno besedilo', () => {
    const notice = getBusinessNotice(
      createBusiness({ verificationStatus: 'REJECTED', rejectionReason: null })
    );

    expect(notice?.text).toBe('Registracija podjetja je bila zavrnjena.');
  });

  it('neaktivno podjetje ima prednost pred statusom preverjanja', () => {
    const notice = getBusinessNotice(
      createBusiness({ isActive: false, verificationStatus: 'PENDING' })
    );

    expect(notice?.tone).toBe('error');
    expect(notice?.text).toContain('onemogočeno');
  });
});