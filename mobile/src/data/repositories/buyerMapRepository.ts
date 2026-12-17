import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';
import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';

export type MapCoordinates = {
  latitude: number;
  longitude: number;
};

export type MapOfferType = 'RESERVABLE' | 'PROMOTION';

export type MapQuery = {
  center: MapCoordinates;
  radiusMeters: number;
  categorySlug?: string;
  type?: MapOfferType;
  search?: string;
};

export type MapLocation = MapCoordinates & {
  id: string;
  businessId: string;
  businessName: string;
  locationName: string;
  streetAddress: string;
  city: string;
  distanceMeters: number;
  activeOfferCount: number;
};

export type MapOffer = BuyerOffer & {
  locationId: string;
  distanceMeters: number;
};

type MapLocationRow =
  Database['public']['Functions']['get_map_locations']['Returns'][number];

type SearchOfferRow =
  Database['public']['Functions']['search_offers']['Returns'][number];

type SelectedLocation = Pick<MapLocation, 'id' | 'businessId'>;

const PAGE_SIZE = 200;

function buildLocationParams(query: MapQuery) {
  return {
    p_latitude: query.center.latitude,
    p_longitude: query.center.longitude,
    p_radius_meters: query.radiusMeters,
    p_category_slug: query.categorySlug,
    p_type: query.type,
  };
}

function toMapLocation(
  row: MapLocationRow | SearchOfferRow,
  activeOfferCount: number
): MapLocation {
  return {
    id: row.location_id,
    businessId: row.business_id,
    businessName: row.business_name,
    locationName: row.location_name,
    streetAddress: row.street_address,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    distanceMeters: row.distance_meters,
    activeOfferCount,
  };
}

// Rezultate pridobimo po straneh, saj RPC omejuje
// največje število ponudb v posameznem odgovoru.
async function searchOffers(
  query: MapQuery,
  businessId?: string
): Promise<SearchOfferRow[]> {
  const rows: SearchOfferRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase.rpc('search_offers', {
      ...buildLocationParams(query),
      p_search: query.search?.trim() || undefined,
      p_business_id: businessId,
      p_limit: PAGE_SIZE,
      p_offset: offset,
    });

    if (error) throw error;

    const page = data ?? [];

    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }

    offset += PAGE_SIZE;
  }

  return rows;
}

// Več ponudb iste poslovalnice predstavimo z enim označevalnikom.
function groupOffersByLocation(
  rows: SearchOfferRow[]
): MapLocation[] {
  const locations = new Map<string, MapLocation>();

  for (const row of rows) {
    const existing = locations.get(row.location_id);

    if (existing) {
      existing.activeOfferCount += 1;
    } else {
      locations.set(
        row.location_id,
        toMapLocation(row, 1)
      );
    }
  }

  return [...locations.values()].sort(
    (a, b) => a.distanceMeters - b.distanceMeters
  );
}

// Slike so shranjene v zasebnem Storage bucketu.
// Če podpisanega URL-ja ni mogoče pridobiti, ponudbo vseeno prikažemo.
async function getImageUrls(
  rows: SearchOfferRow[]
): Promise<Map<string, string>> {
  const paths = [
    ...new Set(
      rows
        .map(row => row.image_path)
        .filter((path): path is string => Boolean(path))
    ),
  ];

  const urls = new Map<string, string>();

  if (paths.length === 0) {
    return urls;
  }

  const { data, error } = await supabase.storage
    .from('offer-images')
    .createSignedUrls(paths, 60 * 60);

  if (!error) {
    data?.forEach((image, index) => {
      const path = paths[index];

      if (path && image.signedUrl) {
        urls.set(path, image.signedUrl);
      }
    });
  }

  return urls;
}

export const buyerMapRepository = {
  async getLocations(
    query: MapQuery
  ): Promise<MapLocation[]> {
    // RPC za zemljevid ne podpira besedilnega iskanja,
    // zato pri iskalnem nizu združimo najdene ponudbe po lokacijah.
    if (query.search?.trim()) {
      const rows = await searchOffers(query);

      return groupOffersByLocation(rows);
    }

    const { data, error } = await supabase.rpc(
      'get_map_locations',
      buildLocationParams(query)
    );

    if (error) throw error;

    return (data ?? []).map(row =>
      toMapLocation(row, row.active_offer_count)
    );
  },

  async getOffers(
    query: MapQuery,
    location?: SelectedLocation
  ): Promise<MapOffer[]> {
    const rows = await searchOffers(
      query,
      location?.businessId
    );

    // Podjetje ima lahko več poslovalnic.
    // Prikažemo samo ponudbe izbrane poslovalnice.
    const matchingRows = location
      ? rows.filter(row => row.location_id === location.id)
      : rows;

    const imageUrls = await getImageUrls(matchingRows);

    return matchingRows.map(row => ({
      id: row.offer_id,
      type: row.type,
      title: row.title,
      businessName: row.business_name,
      originalPrice: row.original_price ?? null,
      discountedPrice: row.discounted_price ?? null,
      discountPercentage: row.discount_percentage ?? null,
      quantity: row.available_quantity ?? null,
      locationId: row.location_id,
      distanceMeters: row.distance_meters,
      imageUrl: row.image_path
        ? imageUrls.get(row.image_path) ?? null
        : null,
    }));
  },
};
