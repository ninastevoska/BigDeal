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
// Podatki, ki jih potrebuje promocijski zaslon.
export type PromotionDetails = {
  id: string;
  title: string;
  description: string | null;
  terms: string | null;
  discountPercentage: number | null;
  validUntil: string | null;
  imageUrl: string | null;
  businessId: string;
  businessName: string;
  locationName: string;
  streetAddress: string;
  city: string;
  postalCode: string;
  countryCode: string;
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
  }, // pridobivanje ponudbe po idju
  async getById(offerId: string): Promise<PromotionDetails | null> {
      // Podrobnosti beremo iz tabel. RLS preveri javno dostopnost ponudbe.
      const { data: offer, error } = await supabase
        .from('offers')
        .select(`
          id, type, title, description, terms, discount_percentage,
          valid_until, image_path,
          location:business_locations (
            id, name, street_address, city, postal_code, country_code,
            business:businesses (id, name)
          )
        `)
        .eq('id', offerId)
        .eq('type', 'PROMOTION')
        .maybeSingle();
  
      if (error) throw error;
      if (!offer || !offer.location || !offer.location.business) return null;
  
      // Zasebni Storage zahteva podpisan URL. Manjkajoča slika ni napaka zaslona.
      let imageUrl: string | null = null;
      if (offer.image_path) {
        const { data: image, error: imageError } = await supabase.storage
          .from('offer-images')
          .createSignedUrl(offer.image_path, 60 * 60);
  
        if (!imageError) imageUrl = image?.signedUrl ?? null;
      }
  
      return {
        id: offer.id,
        title: offer.title,
        description: offer.description,
        terms: offer.terms,
        discountPercentage: offer.discount_percentage,
        validUntil: offer.valid_until,
        imageUrl,
        businessId: offer.location.business.id,
        businessName: offer.location.business.name,
        locationName: offer.location.name,
        streetAddress: offer.location.street_address,
        city: offer.location.city,
        postalCode: offer.location.postal_code,
        countryCode: offer.location.country_code,
      };
    },
};