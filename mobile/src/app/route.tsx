import { useEffect, useState } from 'react';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  StyleSheet,
  View,
} from 'react-native';

import RouteScreen from '@/features/map/screens/Route/RouteScreen';

import { routingRepository } from '@/data/repositories/routingRepository';

import type { MapCoordinates } from '@/data/repositories/buyerMapRepository';

import { EmptyState } from '@/shared/components/EmptyState';
import { LoadingState } from '@/shared/components/LoadingState';

import { colors } from '@/theme/colors';

type DestinationResult = {
  offerId: string;
  destination: MapCoordinates | null;
};

function readParam(
  value: string | string[] | undefined
): string | undefined {
  return typeof value === 'string'
    ? value
    : undefined;
}

export default function RoutePage() {
  const router = useRouter();

  const params = useLocalSearchParams();

  const [destinationResult, setDestinationResult] =
    useState<DestinationResult | null>(null);

  const offerId = readParam(params.offerId);

  const latitudeValue = readParam(params.latitude);
  const longitudeValue = readParam(params.longitude);

  const latitude = latitudeValue?.trim()
    ? Number(latitudeValue)
    : NaN;

  const longitude = longitudeValue?.trim()
    ? Number(longitudeValue)
    : NaN;

  const businessName = readParam(params.businessName);
  const address = readParam(params.address);
  const offerKind = readParam(params.offerKind);

  // Pri odpiranju iz podrobnosti ponudbe pridobimo
  // koordinate poslovalnice iz podatkovne baze.
  useEffect(() => {
    if (!offerId) return;

    let cancelled = false;

    async function loadDestination(id: string) {
      try {
        const destination =
          await routingRepository.getOfferDestination(id);

        if (!cancelled) {
          setDestinationResult({
            offerId: id,
            destination,
          });
        }
      } catch {
        if (!cancelled) {
          setDestinationResult({
            offerId: id,
            destination: null,
          });
        }
      }
    }

    void loadDestination(offerId);

    return () => {
      cancelled = true;
    };
  }, [offerId]);

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  // Preverimo podatke o poslovalnici in vrsti ponudbe.
  if (
    !businessName?.trim() ||
    !address?.trim() ||
    (
      offerKind !== 'RESERVABLE' &&
      offerKind !== 'PROMOTION' &&
      offerKind !== 'MIXED'
    )
  ) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Lokacija ni na voljo"
          description="Podatkov o ciljni lokaciji ni bilo mogoče pridobiti."
          actionLabel="Nazaj"
          onAction={handleBack}
        />
      </View>
    );
  }

  let destination: MapCoordinates | null = null;

  if (offerId) {
    // Pri podatkih iz ponudbe počakamo na odgovor baze.
    if (destinationResult?.offerId !== offerId) {
      return (
        <View style={styles.container}>
          <LoadingState message="Pridobivam lokacijo poslovalnice ..." />
        </View>
      );
    }

    destination = destinationResult.destination;
  } else if (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  ) {
    // Pri odpiranju iz zemljevida koordinate že poznamo.
    destination = {
      latitude,
      longitude,
    };
  }

  if (!destination) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Lokacija ni na voljo"
          description="Poti do poslovalnice trenutno ni mogoče prikazati."
          actionLabel="Nazaj"
          onAction={handleBack}
        />
      </View>
    );
  }

  return (
    <RouteScreen
      destination={destination}
      businessName={businessName}
      address={address}
      offerKind={offerKind}
      onBack={handleBack}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});