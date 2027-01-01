import { supabase } from '@/data/supabase/client';

// Administracija platforme: pregled, potrditev in zavrnitev podjetij.
// Vse funkcije v bazi preverijo, da je uporabnik v platform_admins.

export type AdminBusinessStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type AdminBusiness = {
  id: string;
  name: string;
  legalName: string;
  registrationNumber: string;
  taxNumber: string;
  email: string;
  phone: string | null;
  websiteUrl: string | null;
  status: AdminBusinessStatus;
  rejectionReason: string | null;
  isActive: boolean;
  createdAt: string;
  address: string | null;
  locationName: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
};

type AdminBusinessRow = {
  business_id: string;
  name: string;
  legal_name: string;
  registration_number: string;
  tax_number: string;
  email: string;
  phone: string | null;
  website_url: string | null;
  verification_status: AdminBusinessStatus;
  rejection_reason: string | null;
  is_active: boolean;
  created_at: string;
  location_name: string | null;
  street_address: string | null;
  postal_code: string | null;
  city: string | null;
  owner_first_name: string | null;
  owner_last_name: string | null;
  owner_email: string | null;
};

function toAddress(row: AdminBusinessRow): string | null {
  const place = [row.postal_code, row.city].filter(Boolean).join(' ');
  const address = [row.street_address, place].filter(Boolean).join(', ');

  return address || null;
}

export const adminRepository = {
  // Napaka pomeni, da uporabnik ni admin: vrstice v profilu ne pokažemo.
  async isPlatformAdmin(): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_platform_admin');

    if (error) return false;

    return data === true;
  },

  async getBusinesses(status: AdminBusinessStatus): Promise<AdminBusiness[]> {
    const { data, error } = await supabase.rpc('admin_get_businesses', { p_status: status });

    if (error) throw error;

    return ((data ?? []) as AdminBusinessRow[]).map((row) => {
      const ownerName = [row.owner_first_name, row.owner_last_name]
        .map((part) => (part ?? '').trim())
        .filter(Boolean)
        .join(' ');

      return {
        id: row.business_id,
        name: row.name,
        legalName: row.legal_name,
        registrationNumber: row.registration_number,
        taxNumber: row.tax_number,
        email: row.email,
        phone: row.phone,
        websiteUrl: row.website_url,
        status: row.verification_status,
        rejectionReason: row.rejection_reason,
        isActive: row.is_active,
        createdAt: row.created_at,
        address: toAddress(row),
        locationName: row.location_name,
        ownerName: ownerName || null,
        ownerEmail: row.owner_email,
      };
    });
  },

  async verifyBusiness(businessId: string): Promise<void> {
    const { error } = await supabase.rpc('admin_verify_business', { p_business_id: businessId });

    if (error) throw error;
  },

  async rejectBusiness(businessId: string, reason: string): Promise<void> {
    const { error } = await supabase.rpc('admin_reject_business', {
      p_business_id: businessId,
      p_reason: reason.trim(),
    });

    if (error) throw error;
  },
};

export function getAdminErrorMessage(error: unknown): string {
  const message =
    error && typeof error === 'object' && typeof (error as { message?: unknown }).message === 'string'
      ? (error as { message: string }).message
      : '';

  switch (message) {
    case 'FORBIDDEN':
      return 'Za to dejanje nimaš administratorskih pravic.';
    case 'REASON_REQUIRED':
      return 'Vnesi razlog zavrnitve.';
    case 'BUSINESS_NOT_FOUND':
      return 'Podjetja ni več. Osveži seznam.';
    default:
      return /network request failed|failed to fetch/i.test(message)
        ? 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.'
        : 'Dejanja ni bilo mogoče izvesti. Poskusi znova.';
  }
}
