import type {
  MapCoordinates,
  MapQuery,
} from '@/data/repositories/buyerMapRepository';

import type {
  MapArea,
  MapFilterValues,
} from './mapTypes';

export const MAP_AREAS: MapArea[] = [
  {
    id: 'maribor',
    name: 'Maribor',
    center: { latitude: 46.5547, longitude: 15.6459 },
  },
  {
    id: 'ljubljana',
    name: 'Ljubljana',
    center: { latitude: 46.0511, longitude: 14.5062 },
  },
  {
    id: 'celje',
    name: 'Celje',
    center: { latitude: 46.2309, longitude: 15.2604 },
  },
  {
    id: 'kranj',
    name: 'Kranj',
    center: { latitude: 46.2389, longitude: 14.3556 },
  },
  {
    id: 'koper',
    name: 'Koper',
    center: { latitude: 45.5481, longitude: 13.7302 },
  },
  {
    id: 'novo-mesto',
    name: 'Novo mesto',
    center: { latitude: 45.803, longitude: 15.1689 },
  },
];

export const DEFAULT_MAP_AREA = MAP_AREAS[0];

export const RADIUS_OPTIONS = [
  1000,
  2000,
  5000,
  10000,
  20000,
  50000,
] as const;

export const DEFAULT_MAP_FILTERS: MapFilterValues = {
  search: '',
  categorySlug: null,
  offerType: 'ALL',
  radiusMeters: 5000,
};

export function buildMapQuery(
  center: MapCoordinates,
  filters: MapFilterValues
): MapQuery {
  return {
    center,
    radiusMeters: filters.radiusMeters,
    categorySlug: filters.categorySlug ?? undefined,
    type: filters.offerType === 'ALL'
      ? undefined
      : filters.offerType,
    search: filters.search.trim() || undefined,
  };
}

export function formatDistance(distanceMeters: number): string {
  if (
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 0
  ) {
    return '';
  }

  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }

  const kilometers = distanceMeters / 1000;

  return `${kilometers.toLocaleString('sl-SI', {
    maximumFractionDigits: 1,
  })} km`;
}

// Iskalni radij pretvorimo v geografsko območje zemljevida.
export function getMapRegion(
  center: MapCoordinates,
  radiusMeters: number
) {
  const metersPerDegree = 111320;

  const latitudeRadians =
    center.latitude * Math.PI / 180;

  const longitudeScale = Math.max(
    Math.abs(Math.cos(latitudeRadians)),
    0.01
  );

  const diameter = radiusMeters * 2;

  return {
    latitude: center.latitude,
    longitude: center.longitude,
    latitudeDelta: diameter / metersPerDegree,
    longitudeDelta:
      diameter / (metersPerDegree * longitudeScale),
  };
}

export function coordinatesEqual(
  first: MapCoordinates,
  second: MapCoordinates,
  tolerance = 0.0001
): boolean {
  return (
    Math.abs(first.latitude - second.latitude) < tolerance &&
    Math.abs(first.longitude - second.longitude) < tolerance
  );
}
