
import { supabase } from '@/data/supabase/client';
import type { Database } from '@/data/supabase/database.types';
import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';

export type MapCoordinates = {
  latitude: number;
  longitude: number;
};

export type MapOfferType = 'RESERVABLE' | 'PROMOTION';

export type MapLocationKind = MapOfferType | 'MIXED';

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
  offerKind: MapLocationKind;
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
  activeOfferCount: number,
  offerKind: MapLocationKind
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
    offerKind,
  };
}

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

// Če poslovalnica ponuja obe vrsti ponudb,
// jo označimo kot mešano, brez podvajanja označevalnikov.
function mergeLocations(
  items: MapLocation[]
): MapLocation[] {
  const locations = new Map<string, MapLocation>();

  for (const item of items) {
    const existing = locations.get(item.id);

    if (existing) {
      locations.set(item.id, {
        ...existing,
        activeOfferCount:
          existing.activeOfferCount + item.activeOfferCount,
        offerKind:
          existing.offerKind === item.offerKind
            ? existing.offerKind
            : 'MIXED',
      });
    } else {
      locations.set(item.id, item);
    }
  }

  return [...locations.values()].sort(
    (a, b) => a.distanceMeters - b.distanceMeters
  );
}

function groupOffersByLocation(
  rows: SearchOfferRow[]
): MapLocation[] {
  return mergeLocations(
    rows.map(row => toMapLocation(row, 1, row.type))
  );
}

async function getLocationsForType(
  query: MapQuery,
  type: MapOfferType
): Promise<MapLocation[]> {
  const { data, error } = await supabase.rpc(
    'get_map_locations',
    {
      ...buildLocationParams(query),
      p_type: type,
    }
  );

  if (error) throw error;

  return (data ?? []).map(row =>
    toMapLocation(row, row.active_offer_count, type)
  );
}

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
    if (query.search?.trim()) {
      const rows = await searchOffers(query);

      return groupOffersByLocation(rows);
    }

    // Ob izbranem filtru potrebujemo samo eno poizvedbo.
    if (query.type) {
      return getLocationsForType(query, query.type);
    }

    // Pri vseh ponudbah pridobimo obe vrsti vzporedno,
    // nato združimo rezultate po poslovalnicah.
    const [reservable, promotional] = await Promise.all([
      getLocationsForType(query, 'RESERVABLE'),
      getLocationsForType(query, 'PROMOTION'),
    ]);

    return mergeLocations([
      ...reservable,
      ...promotional,
    ]);
  },

  async getOffers(
    query: MapQuery,
    location?: SelectedLocation
  ): Promise<MapOffer[]> {
    const rows = await searchOffers(
      query,
      location?.businessId
    );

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
