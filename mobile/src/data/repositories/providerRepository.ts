import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';

type MyBusinessRow =
  Database['public']['Functions']['get_my_businesses']['Returns'][number];

export type BusinessVerificationStatus =
  Database['public']['Enums']['business_verification_status'];

export type BusinessMemberRole =
  Database['public']['Enums']['business_member_role'];

export type ProviderPermissions = {
  canManageOffers: boolean;
  canManageReservations: boolean;
  canConfirmPickups: boolean;
  canViewStatistics: boolean;
  canManageTeam: boolean;
  canViewAuditLogs: boolean;
};

// Podjetje, v katerem je prijavljeni uporabnik aktiven član.
export type ProviderBusiness = {
  id: string;
  name: string;
  logoPath: string | null;
  verificationStatus: BusinessVerificationStatus;
  rejectionReason: string | null;
  isActive: boolean;
  role: BusinessMemberRole;
  locationId: string | null;
  locationName: string | null;
  permissions: ProviderPermissions;
};

function mapBusiness(row: MyBusinessRow): ProviderBusiness {
  return {
    id: row.business_id,
    name: row.business_name,
    logoPath: row.logo_path ?? null,
    verificationStatus: row.verification_status,
    rejectionReason: row.rejection_reason ?? null,
    isActive: row.is_active,
    role: row.role,
    locationId: row.location_id ?? null,
    locationName: row.location_name ?? null,
    // Zaledni sistem lastniku vrne vsa pooblastila kot TRUE.
    permissions: {
      canManageOffers: row.can_manage_offers,
      canManageReservations: row.can_manage_reservations,
      canConfirmPickups: row.can_confirm_pickups,
      canViewStatistics: row.can_view_statistics,
      canManageTeam: row.can_manage_team,
      canViewAuditLogs: row.can_view_audit_logs,
    },
  };
}

export const providerRepository = {
  // Podjetja, v katerih je uporabnik aktiven član, z vlogo in pooblastili.
  async getMyBusinesses(): Promise<ProviderBusiness[]> {
    const { data, error } = await supabase.rpc('get_my_businesses');

    if (error) throw error;

    return (data ?? []).map(mapBusiness);
  },

  async getFirstName(userId: string): Promise<string | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('first_name')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;

    const firstName = data?.first_name?.trim();
    return firstName ? firstName : null;
  },

  // Število potrjenih rezervacij, katerih termin prevzema je danes.
  async getTodayPickupCount(businessId: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const { data, error } = await supabase.rpc('get_business_reservations', {
      p_business_id: businessId,
      p_status: 'CONFIRMED',
      p_from: startOfDay.toISOString(),
      p_to: endOfDay.toISOString(),
    });

    if (error) throw error;

    return (data ?? []).length;
  },
};