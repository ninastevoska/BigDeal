import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { supabase } from '@/data/supabase/client';
import { createQueryBuilder, type SupabaseMock } from '@/test-utils/supabaseMock';

import { providerRepository } from '../providerRepository';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
    storage: { from: jest.fn() },
  },
}));

const mockSupabase = supabase as unknown as SupabaseMock;

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('providerRepository.getMyBusinesses', () => {
  it('preslika podjetja in pooblastila iz get_my_businesses', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [
        {
          business_id: 'business-1',
          business_name: 'Pekarna Zlato Zrno',
          logo_path: null,
          verification_status: 'VERIFIED',
          rejection_reason: null,
          is_active: true,
          role: 'EMPLOYEE',
          location_id: 'location-1',
          location_name: 'Pekarna Center',
          can_manage_offers: false,
          can_manage_reservations: true,
          can_confirm_pickups: true,
          can_view_statistics: false,
          can_manage_team: false,
          can_view_audit_logs: false,
        },
      ],
      error: null,
    });

    const businesses = await providerRepository.getMyBusinesses();

    expect(mockSupabase.rpc).toHaveBeenCalledWith('get_my_businesses');
    expect(businesses).toEqual([
      {
        id: 'business-1',
        name: 'Pekarna Zlato Zrno',
        logoPath: null,
        verificationStatus: 'VERIFIED',
        rejectionReason: null,
        isActive: true,
        role: 'EMPLOYEE',
        locationId: 'location-1',
        locationName: 'Pekarna Center',
        permissions: {
          canManageOffers: false,
          canManageReservations: true,
          canConfirmPickups: true,
          canViewStatistics: false,
          canManageTeam: false,
          canViewAuditLogs: false,
        },
      },
    ]);
  });

  it('vrne prazen seznam, če uporabnik ni član nobenega podjetja', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: [], error: null });

    await expect(providerRepository.getMyBusinesses()).resolves.toEqual([]);
  });

  it('posreduje napako zalednega sistema', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: new Error('permission denied') });

    await expect(providerRepository.getMyBusinesses()).rejects.toThrow('permission denied');
  });
});

describe('providerRepository.getFirstName', () => {
  it('vrne obrezano ime iz profila', async () => {
    const builder = createQueryBuilder({ data: { first_name: '  Sara ' }, error: null });
    mockSupabase.from.mockReturnValue(builder);

    await expect(providerRepository.getFirstName('user-1')).resolves.toBe('Sara');
    expect(mockSupabase.from).toHaveBeenCalledWith('profiles');
    expect(builder.eq).toHaveBeenCalledWith('id', 'user-1');
  });

  it('vrne null za prazno ime', async () => {
    mockSupabase.from.mockReturnValue(createQueryBuilder({ data: { first_name: '' }, error: null }));

    await expect(providerRepository.getFirstName('user-1')).resolves.toBeNull();
  });
});

describe('providerRepository.getTodayPickupCount', () => {
  it('prešteje potrjene rezervacije z današnjim terminom', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 17, 10, 30));
    mockSupabase.rpc.mockResolvedValue({
      data: [{ reservation_id: 'r1' }, { reservation_id: 'r2' }],
      error: null,
    });

    const count = await providerRepository.getTodayPickupCount('business-1');

    expect(count).toBe(2);
    expect(mockSupabase.rpc).toHaveBeenCalledWith('get_business_reservations', {
      p_business_id: 'business-1',
      p_status: 'CONFIRMED',
      p_from: new Date(2026, 11, 17).toISOString(),
      p_to: new Date(2026, 11, 18).toISOString(),
    });
  });

  it('posreduje napako zalednega sistema', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: new Error('FORBIDDEN') });

    await expect(providerRepository.getTodayPickupCount('business-1')).rejects.toThrow('FORBIDDEN');
  });
});