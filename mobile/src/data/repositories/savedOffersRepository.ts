import { supabase } from '@/data/supabase/client';
import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';

// Shranjena ponudba za seznam v profilu (get_saved_offers).
// isAvailable je false, ko je ponudba potekla, razprodana ali umaknjena.
export type SavedOffer = BuyerOffer & {
  city: string;
  validUntil: string | null;
  isAvailable: boolean;
  savedAt: string;
};

type SavedOfferRow = {
  offer_id: string;
  type: 'PROMOTION' | 'RESERVABLE';
  title: string;
  image_path: string | null;
  original_price: number | null;
  discounted_price: number | null;
  discount_percentage: number | null;
  valid_until: string | null;
  business_name: string;
  city: string;
  is_available: boolean;
  saved_at: string;
};

async function getImageUrls(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();

  if (paths.length === 0) return urls;

  const { data, error } = await supabase.storage
    .from('offer-images')
    .createSignedUrls(paths, 60 * 60);

  // Brez slike prikažemo nadomestno ikono.
  if (error) return urls;

  data?.forEach((image, index) => {
    const path = paths[index];

    if (path && image.signedUrl) urls.set(path, image.signedUrl);
  });

  return urls;
}

// Priljubljene ponudbe trenutnega uporabnika.
// Neprijavljen uporabnik nima shranjenih ponudb.
export const savedOffersRepository = {
  // Vse shranjene ponudbe prijavljenega uporabnika: najprej aktualne,
  // nato potekle, znotraj tega najnovejše shranjene najprej.
  async getSavedOffers(): Promise<SavedOffer[]> {
    const { data, error } = await supabase.rpc('get_saved_offers');

    if (error) throw error;

    const rows = (data ?? []) as SavedOfferRow[];
    const paths = [
      ...new Set(rows.map((row) => row.image_path).filter((path): path is string => Boolean(path))),
    ];
    const urls = await getImageUrls(paths);

    return rows.map((row) => ({
      id: row.offer_id,
      type: row.type,
      title: row.title,
      businessName: row.business_name,
      originalPrice: row.original_price ?? null,
      discountedPrice: row.discounted_price ?? null,
      discountPercentage: row.discount_percentage ?? null,
      quantity: null,
      imageUrl: row.image_path ? (urls.get(row.image_path) ?? null) : null,
      city: row.city,
      validUntil: row.valid_until,
      isAvailable: row.is_available,
      savedAt: row.saved_at,
    }));
  },

  async getSavedOfferIds(): Promise<Set<string>> {
    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) return new Set<string>();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) return new Set<string>();// {}
// id.ji vseh priljubljenih ponudb trenutno prijavljenega uporabnika
    const { data, error } = await supabase
      .from('saved_offers')
      .select('offer_id')
      .eq('user_id', user.id);

    if (error) throw error; // pretvorba podatkov pridobljenih iz baze v set ki vsebuje samo id je priljubljenih ponudb
    return new Set((data ?? []).map(item => item.offer_id));
  },

  async toggle(offerId: string, isSaved: boolean): Promise<'saved' | 'removed' | 'sign-in-required'> {

    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) return 'sign-in-required';
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) return 'sign-in-required';

    const result = isSaved
      ? await supabase.from('saved_offers').delete()
          .eq('user_id', user.id)
          .eq('offer_id', offerId)
      : await supabase.from('saved_offers').insert({
          user_id: user.id,
          offer_id: offerId,
        });

    if (result.error) throw result.error;
    return isSaved ? 'removed' : 'saved';
  },
};
