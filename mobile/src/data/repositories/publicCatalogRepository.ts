import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';

// Modela samo za javni katalog. Starih mock modelov ne spreminjamo.
export type BuyerCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  iconIndex: number;
};

export type BuyerOffer = {
  id: string;
  type: 'PROMOTION' | 'RESERVABLE';
  title: string;
  businessName: string;
  originalPrice: number | null;
  discountedPrice: number | null;
  discountPercentage: number | null;
  quantity: number | null;
  imageUrl: string | null;
};

type SearchOfferRow =
  Database['public']['Functions']['search_offers']['Returns'][number];

  //uporabljata ga categoriesscreen in offerlistscreen
export const publicCatalogRepository = {
    //pridobivanje vseh kategorij
  async getCategories(): Promise<BuyerCategory[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, icon')
      .eq('is_active', true)
      .order('sort_order');

    if (error) throw error;

    //iz vsake kategorije ustvari nov objekt category prekopira obstoječa polja, iconIndex pa doda indeks
    return (data ?? []).map((category, index) => ({
      ...category,
      iconIndex: index,
    }));
  },
//pridobivanje ponudb določene kategorije
  async getOffers(categorySlug: string,search = '', type?: 'PROMOTION' | 'RESERVABLE'): Promise<BuyerOffer[]> {
    //p_search poslje iskalni niz v supabase, p type vrsto ponudbe, če filter ni izbran je vrednost undefined, zato se uporabi privzeto iskanje brez omejitve vrste
    const { data, error } = await supabase.rpc('search_offers', {
      p_category_slug: categorySlug,
      p_search: search.trim() || undefined,
      p_type: type,
    });

    if (error) throw error;

    const rows: SearchOfferRow[] = data ?? [];

    // Supabase Storage bucket je zaseben, zato potrebujemo podpisane URL-je.
    // Map iz vseh ponudb pobere poti do slik, filter odstrani prazne poti, new set odstrani podvojene poti 
    const imagePaths = [...new Set(
      rows.map(row => row.image_path).filter(
        (path): path is string => Boolean(path)
      )
    )];
    const urls = new Map<string, string>();
    // povezave veljavne 1 uro
    if (imagePaths.length > 0) {
      const { data: images, error: imageError } = await supabase.storage
        .from('offer-images')
        .createSignedUrls(imagePaths, 60 * 60);

      // Ce slika manjka (npr. seed demo), uporabimo nadomestno ikono.
      if (!imageError) {
        images?.forEach((image, index) => {
          const path = imagePaths[index];
          if (path && image.signedUrl) {
            urls.set(path, image.signedUrl);
          }
        });
      }
    }

    return rows.map(row => ({
      id: row.offer_id,
      type: row.type,
      title: row.title,
      businessName: row.business_name,
      originalPrice: row.original_price ?? null,
      discountedPrice: row.discounted_price ?? null,
      discountPercentage: row.discount_percentage ?? null,
      quantity: row.available_quantity ?? null,
      imageUrl: row.image_path ? (urls.get(row.image_path) ?? null) : null,
    }));
  },
};