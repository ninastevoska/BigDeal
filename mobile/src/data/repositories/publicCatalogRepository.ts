import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';
import { getSignedOfferImageUrls } from './offerImageRepository';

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
  imageUrls?: string[];
  businessId: string;
  businessName: string;
  locationName: string;
  streetAddress: string;
  city: string;
  postalCode: string;
  countryCode: string;
};

export type BuyerPickupSlot = {
  id: string;
  startsAt: string;
  endsAt: string;
};

// Skupni podatki za obe vrsti ponudb; dodatna polja potrebuje Feature 5.
export type OfferDetails = PromotionDetails & {
  type: 'PROMOTION' | 'RESERVABLE';
  originalPrice: number | null;
  discountedPrice: number | null;
  currency: string;
  availableQuantity: number | null;
  maxQuantityPerUser: number | null;
  pickupSlots: BuyerPickupSlot[];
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
  async getOffers(categorySlug: string, search = '', type?: 'PROMOTION' | 'RESERVABLE'): Promise<BuyerOffer[]> {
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
  // Ena funkcija za podrobnosti promocijske IN rezervacijske ponudbe.
  async getById(offerId: string): Promise<OfferDetails | null> {
    const { data: offer, error } = await supabase
      .from('offers')
      .select(`
        id, type, title, description, terms, discount_percentage,
        original_price, discounted_price, currency, valid_until, image_path,
        offer_images(image_path, sort_order),
        inventory:offer_inventory(available_quantity, max_quantity_per_user),
        pickup_slots(id, starts_at, ends_at, is_active),
        location:business_locations (
          id, name, street_address, city, postal_code, country_code,
          business:businesses(id, name)
        )
      `)
      .eq('id', offerId)
      .maybeSingle();

    if (error) throw error;
    if (!offer || !offer.location || !offer.location.business) return null;

    // Pripravimo urejen seznam poti fotografij,
    // ki smo jih že pridobili s poizvedbo.
    const additionalImages = (offer.offer_images ?? [])
      .sort((a, b) => a.sort_order - b.sort_order);

    const imagePaths = [
      offer.image_path,
      ...additionalImages.map(image => image.image_path),
    ].filter((path): path is string => Boolean(path));

    let imageUrl: string | null = null;
    let imageUrls: string[] = [];

    try {
      const urls =
        await getSignedOfferImageUrls(imagePaths);

      imageUrl = offer.image_path
        ? (urls.get(offer.image_path) ?? null)
        : null;

      imageUrls = imagePaths
        .map(path => urls.get(path))
        .filter((url): url is string => Boolean(url));
    } catch {
      // Napaka pri fotografijah ne sme preprečiti
      // prikaza podrobnosti ponudbe.
    }

    // Prikažemo samo aktivne prihodnje termine, razvrščene po času.
    const pickupSlots: BuyerPickupSlot[] = (offer.pickup_slots ?? [])
      .filter(slot => slot.is_active && new Date(slot.ends_at).getTime() > Date.now())
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      .map(slot => ({
        id: slot.id,
        startsAt: slot.starts_at,
        endsAt: slot.ends_at,
      }));

    return {
      id: offer.id,
      type: offer.type,
      title: offer.title,
      description: offer.description,
      terms: offer.terms,
      discountPercentage: offer.discount_percentage,
      originalPrice: offer.original_price,
      discountedPrice: offer.discounted_price,
      currency: offer.currency,
      validUntil: offer.valid_until,
      imageUrl,
      imageUrls,
      businessId: offer.location.business.id,
      businessName: offer.location.business.name,
      locationName: offer.location.name,
      streetAddress: offer.location.street_address,
      city: offer.location.city,
      postalCode: offer.location.postal_code,
      countryCode: offer.location.country_code,
      availableQuantity: offer.inventory?.available_quantity ?? null,
      maxQuantityPerUser: offer.inventory?.max_quantity_per_user ?? null,
      pickupSlots,
    };
  },
};