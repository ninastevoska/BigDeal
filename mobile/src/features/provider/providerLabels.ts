import type {
  BusinessMemberRole,
  BusinessVerificationStatus,
  ProviderBusiness,
} from '@/data/repositories/providerRepository';

export function getRoleLabel(role: BusinessMemberRole): string {
  return role === 'OWNER' ? 'Lastnik' : 'Zaposleni';
}

export function getVerificationLabel(status: BusinessVerificationStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'Potrjeno';
    case 'PENDING':
      return 'Čaka na potrditev';
    case 'REJECTED':
      return 'Zavrnjeno';
  }
}

export type BusinessNotice = {
  tone: 'warning' | 'error';
  text: string;
};

// Obvestilo na vrhu začetnega zaslona, kadar podjetje še ne more poslovati javno.
export function getBusinessNotice(business: ProviderBusiness): BusinessNotice | null {
  if (!business.isActive) {
    return {
      tone: 'error',
      text: 'Podjetje je začasno onemogočeno. Za pomoč se obrni na podporo BigDeal.',
    };
  }

  if (business.verificationStatus === 'PENDING') {
    return {
      tone: 'warning',
      text: 'Podjetje čaka na potrditev. Ponudbe lahko že pripraviš, objaviš pa jih po potrditvi.',
    };
  }

  if (business.verificationStatus === 'REJECTED') {
    return {
      tone: 'error',
      text: business.rejectionReason
        ? `Registracija podjetja je bila zavrnjena: ${business.rejectionReason}`
        : 'Registracija podjetja je bila zavrnjena.',
    };
  }

  return null;
}