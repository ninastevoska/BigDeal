import { useLocalSearchParams } from 'expo-router';

import ProviderStartScreen from '@/features/provider/screens/ProviderStart/ProviderStartScreen';

// Ponudnikov del. Odpre se iz profila: z izbranim podjetjem
// (businessId) ali po ustvarjanju podjetja z izbiro podjetja (picker).
export default function ProviderTab() {
  const { businessId, picker } = useLocalSearchParams<{
    businessId?: string;
    picker?: string;
  }>();
  const initialBusinessId = typeof businessId === 'string' && businessId ? businessId : null;
  const openPicker = picker === '1';

  // Ključ poskrbi, da nova izbira iz profila začne na novo.
  return (
    <ProviderStartScreen
      key={`${initialBusinessId ?? 'shranjeno'}:${openPicker ? 'izbira' : ''}`}
      initialBusinessId={initialBusinessId}
      openPicker={openPicker}
    />
  );
}
