import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MapCoordinates,
  MapLocationKind,
} from '@/data/repositories/buyerMapRepository';

import {
  routingRepository,
  type RouteResult,
  type TravelMode,
} from '@/data/repositories/routingRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { useUserLocation } from '@/shared/hooks/useUserLocation';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import MapView from '../../components/MapView';

import type { MapRoutePreview } from '../../mapTypes';

import {
  formatDistance,
  getMapMarkerAppearance,
} from '../../mapUtils';

type Props = {
  destination: MapCoordinates;
  businessName: string;
  address: string;
  offerKind: MapLocationKind;
  onBack: () => void;
};

type RouteState = {
  key: string;
  route: RouteResult | null;
  message: string | null;
};

const travelModes: {
  value: TravelMode;
  label: string;
}[] = [
  {
    value: 'walking',
    label: 'Peš',
  },
  {
    value: 'driving',
    label: 'Z avtom',
  },
];

// Pretvori trajanje poti v uporabniku razumljivo obliko.
function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes
    ? `${hours} h ${remainingMinutes} min`
    : `${hours} h`;
}

// Pri prikazu poti ne izvajamo iskanja drugih ponudb.
function ignoreMapEvent() {}

export default function RouteScreen({
  destination,
  businessName,
  address,
  offerKind,
  onBack,
}: Props) {
  const [mode, setMode] =
    useState<TravelMode>('walking');

  const [routeState, setRouteState] =
    useState<RouteState | null>(null);

  const [retryVersion, setRetryVersion] =
    useState(0);

  const [navigationError, setNavigationError] =
    useState(false);

  const {
    location,
    loading: locationLoading,
    error: locationError,
    requestLocation,
  } = useUserLocation();

  const { latitude, longitude } = destination;

  const routeColor =
    getMapMarkerAppearance(offerKind).color;

  // Ob odprtju zaslona pridobimo trenutno lokacijo.
  useEffect(() => {
    const timer = setTimeout(() => {
      void requestLocation();
    }, 0);

    return () => clearTimeout(timer);
  }, [requestLocation]);

  // Enolični ključ posameznega izračuna poti.
  const requestKey = location
    ? [
        location.latitude,
        location.longitude,
        latitude,
        longitude,
        mode,
        retryVersion,
      ].join(':')
    : null;

  // Upoštevamo samo rezultat trenutnega izračuna.
  const currentResult =
    routeState && routeState.key === requestKey
      ? routeState
      : null;

  const route = currentResult?.route ?? null;

  const calculating =
    requestKey !== null && currentResult === null;

  // Ponovno izračunamo pot ob spremembi načina potovanja,
  // lokacije ali ponovnem poskusu.
  useEffect(() => {
    if (!location || !requestKey) return;

    let cancelled = false;

    async function loadRoute() {
      try {
        if (!location || !requestKey) return;

        const result =
          await routingRepository.getRoute({
            start: location,
            destination: {
              latitude,
              longitude,
            },
            mode,
          });

        if (!cancelled) {
          setRouteState({
            key: requestKey,
            route: result,
            message: null,
          });
        }
      } catch (error) {
        if (cancelled || !requestKey) return;

        const routeNotFound =
          error instanceof Error &&
          error.message === 'ROUTE_NOT_FOUND';

        setRouteState({
          key: requestKey,
          route: null,
          message: routeNotFound
            ? 'Za izbrani način potovanja ni bilo mogoče najti poti.'
            : 'Poti trenutno ni mogoče izračunati. Poskusi ponovno.',
        });
      }
    }

    void loadRoute();

    // Zastareli odgovori ne smejo prepisati novega izračuna.
    return () => {
      cancelled = true;
    };
  }, [
    location,
    latitude,
    longitude,
    mode,
    requestKey,
  ]);

  // Stabilni podatki preprečujejo nepotrebno
  // ponovno prilagajanje območja zemljevida.
  const routePreview = useMemo<MapRoutePreview>(
    () => ({
      destination: {
        latitude,
        longitude,
      },
      coordinates: route?.coordinates ?? [],
      offerKind,
    }),
    [latitude, longitude, route, offerKind]
  );

  // Dejanska navigacija poteka v zunanji aplikaciji.
  async function openNavigation() {
    setNavigationError(false);

    const destinationValue = encodeURIComponent(
      `${latitude},${longitude}`
    );

    const url =
      'https://www.google.com/maps/dir/?api=1' +
      `&destination=${destinationValue}` +
      `&travelmode=${mode}` +
      '&dir_action=navigate';

    try {
      await Linking.openURL(url);
    } catch {
      setNavigationError(true);
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Glava zaslona */}
        <View style={styles.header}>
          <IconButton
            icon="arrow-left"
            accessibilityLabel="Nazaj"
            onPress={onBack}
          />

          <Text style={styles.screenTitle}>
            Kako do tja?
          </Text>
        </View>

        {/* Informacije o ciljni lokaciji */}
        <View style={styles.destination}>
          <Text style={styles.businessName}>
            {businessName}
          </Text>

          <View style={styles.addressRow}>
            <AppIcon
              name="map-pin"
              size={18}
              color={colors.textSecondary}
            />

            <Text style={styles.address}>
              {address}
            </Text>
          </View>
        </View>

        {/* Izbira načina potovanja */}
        <View style={styles.modeRow}>
          {travelModes.map(item => {
            const selected = mode === item.value;

            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setMode(item.value)}
                style={[
                  styles.modeButton,
                  selected && {
                    borderColor: routeColor,
                    backgroundColor: colors.surfaceSecondary,
                  },
                ]}
              >
                {selected && (
                  <AppIcon
                    name="check"
                    size={16}
                    color={routeColor}
                  />
                )}

                <Text
                  style={[
                    styles.modeLabel,
                    selected && {
                      color: routeColor,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Zemljevid z izračunano potjo */}
        <View style={styles.mapContainer}>
          <MapView
            center={routePreview.destination}
            radiusMeters={1000}
            locations={[]}
            selectedLocationId={null}
            userLocation={location}
            routePreview={routePreview}
            onSelectLocation={ignoreMapEvent}
            onCenterChange={ignoreMapEvent}
            onClearSelection={ignoreMapEvent}
          />
        </View>

        {/* Razdalja, trajanje in navigacija */}
        <View style={styles.summaryCard}>
          {(locationLoading || calculating) && (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                size="small"
                color={routeColor}
              />

              <Text style={styles.secondaryText}>
                {locationLoading
                  ? 'Pridobivam tvojo lokacijo ...'
                  : 'Izračunavam pot ...'}
              </Text>
            </View>
          )}

          {route && !calculating && (
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.secondaryText}>
                  Predviden čas
                </Text>

                <Text
                  style={[
                    styles.summaryValue,
                    { color: routeColor },
                  ]}
                >
                  {formatDuration(route.durationSeconds)}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryItem}>
                <Text style={styles.secondaryText}>
                  Razdalja
                </Text>

                <Text style={styles.summaryValue}>
                  {formatDistance(route.distanceMeters)}
                </Text>
              </View>
            </View>
          )}

          {locationError && !locationLoading && (
            <View style={styles.messageBlock}>
              <Text style={styles.message}>
                Trenutne lokacije ni bilo mogoče pridobiti.
                Preveri dovoljenje za dostop do lokacije.
              </Text>

              <SecondaryButton
                title="Poskusi ponovno"
                size="compact"
                onPress={() => {
                  void requestLocation();
                }}
              />
            </View>
          )}

          {currentResult?.message && !calculating && (
            <View style={styles.messageBlock}>
              <Text style={styles.message}>
                {currentResult.message}
              </Text>

              <SecondaryButton
                title="Poskusi ponovno"
                size="compact"
                onPress={() => {
                  setRetryVersion(value => value + 1);
                }}
              />
            </View>
          )}

          <PrimaryButton
            title="Začni navigacijo"
            fullWidth
            onPress={() => {
              void openNavigation();
            }}
          />

          <Text style={styles.navigationHint}>
            Google Maps
          </Text>

          {navigationError && (
            <Text style={styles.message}>
              Navigacije ni bilo mogoče odpreti.
              Poskusi ponovno.
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  screenTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    flex: 1,
  },

  destination: {
    gap: spacing.xs,
  },

  businessName: {
    ...typography.screenTitle,
    color: colors.text,
  },

  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  address: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },

  modeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  modeButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    padding: spacing.sm,
  },

  modeLabel: {
    ...typography.bodySmall,
    color: colors.text,
  },

  mapContainer: {
    height: 340,
    width: '100%',
  },

  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },

  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },

  summaryValue: {
    ...typography.screenTitle,
    color: colors.text,
  },

  summaryDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border,
  },

  secondaryText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },

  messageBlock: {
    alignItems: 'center',
    gap: spacing.sm,
  },

  message: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  navigationHint: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});