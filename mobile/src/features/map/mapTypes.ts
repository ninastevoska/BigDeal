import type {
  MapCoordinates,
  MapLocation,
  MapOfferType,
} from '@/data/repositories/buyerMapRepository';

export type MapOfferFilter = 'ALL' | MapOfferType;

export type MapDisplayMode = 'map' | 'list';

export type MapFilterValues = {
  search: string;
  categorySlug: string | null;
  offerType: MapOfferFilter;
  radiusMeters: number;
};

export type MapArea = {
  id: string;
  name: string;
  center: MapCoordinates;
};

export type MapViewProps = {
  center: MapCoordinates;
  radiusMeters: number;
  locations: MapLocation[];
  selectedLocationId: string | null;
  userLocation: MapCoordinates | null;
  onSelectLocation: (location: MapLocation) => void;
  onCenterChange: (center: MapCoordinates) => void;
  onClearSelection: () => void;
};