import { supabase } from '@/data/supabase/client';

export type OfferFormCategory = {
  id: string;
  name: string;
};

export type OfferFormLocation = {
  id: string;
  name: string;
  streetAddress: string;
  city: string;
};

// Samo podatki za izbor v obrazcu
export const providerOfferFormRepository = {
  async getOptions(businessId: string): Promise<{
    categories: OfferFormCategory[];
    locations: OfferFormLocation[];
  }> {
    const [categoriesResult, locationsResult] = await Promise.all([
      supabase
        .from('categories')
        .select('id, name')
        .eq('is_active', true)
        .order('sort_order'),
      supabase
        .from('business_locations')
        .select('id, name, street_address, city')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .order('name'),
    ]);

    if (categoriesResult.error) throw categoriesResult.error;
    if (locationsResult.error) throw locationsResult.error;

    return {
      categories: categoriesResult.data ?? [],
      locations: (locationsResult.data ?? []).map((location) => ({
        id: location.id,
        name: location.name,
        streetAddress: location.street_address,
        city: location.city,
      })),
    };
  },
};
