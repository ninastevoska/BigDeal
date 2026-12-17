import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  buyerMapRepository,
  type MapLocation,
  type MapQuery,
} from '@/data/repositories/buyerMapRepository';

import type { MapDisplayMode } from '../mapTypes';

type RequestResult<T> = {
  key: string;
  data: T[];
  error: boolean;
};

// Skupna logika za asinhrono nalaganje poslovalnic in ponudb.
function useMapRequest<T>(
  key: string,
  load: () => Promise<T[]>,
  delay: number,
  enabled = true
) {
  const [result, setResult] =
    useState<RequestResult<T> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const data = await load();

        if (!cancelled) {
          setResult({
            key,
            data,
            error: false,
          });
        }
      } catch {
        if (!cancelled) {
          setResult({
            key,
            data: [],
            error: true,
          });
        }
      }
    }, delay);

    // Zastarela poizvedba ne sme prepisati novejših rezultatov.
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, load, delay, enabled]);

  const currentResult =
    enabled && result?.key === key ? result : null;

  return {
    data: currentResult?.data ?? [],
    loading: enabled && currentResult === null,
    error: currentResult?.error ?? false,
  };
}

export function useMapLocations(
  query: MapQuery,
  selectedLocation: MapLocation | null,
  displayMode: MapDisplayMode
) {
  const [refreshVersion, setRefreshVersion] = useState(0);

  const {
    center: { latitude, longitude },
    radiusMeters,
    categorySlug,
    type,
    search,
  } = query;

  // Parametre stabiliziramo, da navaden ponovni izris
  // zaslona ne sproži nove poizvedbe.
  const params = useMemo<MapQuery>(() => ({
    center: { latitude, longitude },
    radiusMeters,
    categorySlug,
    type,
    search,
  }), [
    latitude,
    longitude,
    radiusMeters,
    categorySlug,
    type,
    search,
  ]);

  const requestKey = JSON.stringify([
    params,
    refreshVersion,
  ]);

  const delay = search?.trim() ? 350 : 0;

  const loadLocations = useCallback(
    () => buyerMapRepository.getLocations(params),
    [params]
  );

  const locationsRequest = useMapRequest(
    requestKey,
    loadLocations,
    delay
  );

  const selectedLocationId = selectedLocation?.id;
  const selectedBusinessId = selectedLocation?.businessId;

  const loadOffers = useCallback(
    () => buyerMapRepository.getOffers(
      params,
      selectedLocationId && selectedBusinessId
        ? {
            id: selectedLocationId,
            businessId: selectedBusinessId,
          }
        : undefined
    ),
    [params, selectedLocationId, selectedBusinessId]
  );

  const offersRequestKey = JSON.stringify([
    requestKey,
    selectedLocationId,
    selectedBusinessId,
    displayMode,
  ]);

  // Ponudbe naložimo samo ob izbiri poslovalnice
  // ali kadar uporabnik preklopi na seznam ponudb.
  const shouldLoadOffers =
    selectedLocation !== null || displayMode === 'list';

  const offersRequest = useMapRequest(
    offersRequestKey,
    loadOffers,
    delay,
    shouldLoadOffers
  );

  const refresh = useCallback(() => {
    setRefreshVersion(version => version + 1);
  }, []);

  return {
    locations: locationsRequest.data,
    offers: offersRequest.data,

    loadingLocations: locationsRequest.loading,
    loadingOffers: offersRequest.loading,

    locationsError: locationsRequest.error,
    offersError: offersRequest.error,

    refresh,
  };
}
