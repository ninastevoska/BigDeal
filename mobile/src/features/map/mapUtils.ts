import { colors } from '@/theme/colors';

import type {
  MapArea,
  MapFilterValues,
} from './mapTypes';

import type {
  MapCoordinates,
  MapLocationKind,
  MapQuery,
} from '@/data/repositories/buyerMapRepository';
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

export const MAP_PIN_PATH =
  'M20 48C16 42 3 28 3 20A17 17 0 1 1 37 20C37 28 24 42 20 48Z';

export function getMapMarkerAppearance(kind: MapLocationKind) {
  switch (kind) {
    case 'RESERVABLE':
      return {
        color: colors.mapReservable,
        label: 'Rezervacijske',
        paths: [
          'M13 16H27L28 30H12L13 16Z',
          'M16 16V13A4 4 0 0 1 24 13V16',
        ],
      };

    case 'PROMOTION':
      return {
        color: colors.mapPromotion,
        label: 'Promocijske',
        paths: [
          'M11 12H20L29 21L20 30L11 21Z',
          'M15 16H15.1',
        ],
      };

    case 'MIXED':
      return {
        color: colors.mapMixed,
        label: 'Obe vrsti',
        paths: [
          'M11 17L14 11H26L29 17H11Z',
          'M13 17V30H27V17',
          'M18 30V23H23V30',
        ],
      };
  }
}