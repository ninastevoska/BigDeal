import { useCallback, useRef, useState } from 'react';
import * as Location from 'expo-location';

export type UserLocationCoordinates = Pick<
  Location.LocationObjectCoords,
  'latitude' | 'longitude'
>;

export function useUserLocation() {
  const [location, setLocation] =
    useState<UserLocationCoordinates | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requesting = useRef(false);

  const requestLocation = useCallback(async () => {
    if (requesting.current) {
      return null;
    }

    requesting.current = true;

    setLoading(true);
    setError(null);

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        setError(
          'Dostop do lokacije ni dovoljen. Območje lahko izbereš ročno.'
        );

        return null;
      }

      const position =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

      const coordinates: UserLocationCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setLocation(coordinates);

      return coordinates;
    } catch {
      setError(
        'Trenutne lokacije ni bilo mogoče pridobiti. Poskusi ponovno ali izberi območje ročno.'
      );

      return null;
    } finally {
      requesting.current = false;
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    location,
    loading,
    error,
    requestLocation,
    clearError,
  };
}
