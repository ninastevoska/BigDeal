import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/data/supabase/client';

import type { MapCoordinates } from './buyerMapRepository';

// Podprta načina potovanja.
export type TravelMode = 'walking' | 'driving';

// Podatki, potrebni za izračun poti.
export type RouteRequest = {
  start: MapCoordinates;
  destination: MapCoordinates;
  mode: TravelMode;
};

// Rezultat izračuna poti.
export type RouteResult = {
  coordinates: MapCoordinates[];
  distanceMeters: number;
  durationSeconds: number;
};

// Preveri koordinate, prejete iz zalednega sistema.
function isValidCoordinates(
  value: unknown
): value is MapCoordinates {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const coordinates = value as Partial<MapCoordinates>;

  const { latitude, longitude } = coordinates;

  return (
    typeof latitude === 'number' &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === 'number' &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

// Preveri veljavnost odgovora zalednega sistema.
function isValidRoute(
  value: unknown
): value is RouteResult {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const route = value as Partial<RouteResult>;

  return (
    Array.isArray(route.coordinates) &&
    route.coordinates.length >= 2 &&
    route.coordinates.every(isValidCoordinates) &&
    typeof route.distanceMeters === 'number' &&
    Number.isFinite(route.distanceMeters) &&
    route.distanceMeters >= 0 &&
    typeof route.durationSeconds === 'number' &&
    Number.isFinite(route.durationSeconds) &&
    route.durationSeconds >= 0
  );
}

export const routingRepository = {


    // Pridobi koordinate poslovalnice izbrane ponudbe.
    async getOfferDestination(
    offerId: string
    ): Promise<MapCoordinates | null> {
    const { data, error } = await supabase
        .rpc('get_offer_route_destination', {
        p_offer_id: offerId,
        })
        .maybeSingle();

    if (error) {
        throw new Error('ROUTING_UNAVAILABLE');
    }

    if (!data) {
        return null;
    }

    if (!isValidCoordinates(data)) {
        throw new Error('ROUTING_UNAVAILABLE');
    }

    return {
        latitude: data.latitude,
        longitude: data.longitude,
    };
    },
  // Pridobi pot med trenutno lokacijo in poslovalnico.
  async getRoute(
    request: RouteRequest
  ): Promise<RouteResult> {
    const { data, error } =
      await supabase.functions.invoke<unknown>(
        'get-route',
        {
          body: request,
        }
      );

    if (error) {
      // Prepoznamo primer, ko poti ni mogoče najti.
      if (error instanceof FunctionsHttpError) {
        const body = await error.context
          .json()
          .catch(() => null);

        if (body?.error === 'ROUTE_NOT_FOUND') {
          throw new Error('ROUTE_NOT_FOUND');
        }
      }

      throw new Error('ROUTING_UNAVAILABLE');
    }

    if (!isValidRoute(data)) {
      throw new Error('ROUTING_UNAVAILABLE');
    }

    return data;
  },
};