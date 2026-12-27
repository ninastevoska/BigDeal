import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import NativeMapView, {
  Marker,
  Polyline,
} from 'react-native-maps';

import { AppIcon } from '@/shared/components/AppIcon';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import type { MapViewProps } from '../mapTypes';

import {
  getMapRegion,
  getMapMarkerAppearance,
} from '../mapUtils';

export default function MapView({
  center,
  radiusMeters,
  locations,
  selectedLocationId,
  userLocation,
  onSelectLocation,
  onCenterChange,
  onClearSelection,
  routePreview,
}: MapViewProps) {
  const mapRef = useRef<NativeMapView>(null);

  const [mapReady, setMapReady] = useState(false);
  const [layoutReady, setLayoutReady] = useState(false);

  const { latitude, longitude } = center;
  const routeColor = routePreview
    ? getMapMarkerAppearance(routePreview.offerKind).color
    : colors.primary;

  // Ob spremembi območja ali radija premaknemo zemljevid.
  useEffect(() => {
    if (routePreview) return;

    const region = getMapRegion(
      { latitude, longitude },
      radiusMeters
    );

    mapRef.current?.animateToRegion(region, 250);
  }, [
    latitude,
    longitude,
    radiusMeters,
    routePreview,
  ]);

  // Pri prikazu poti prilagodimo zemljevid tako,
  // da sta vidni začetna in ciljna lokacija ter celotna pot.
  useEffect(() => {
    if (!mapReady || !layoutReady || !routePreview) {
      return;
    }

    const points = [
      ...routePreview.coordinates,
      routePreview.destination,
    ];

    if (userLocation) {
      points.push(userLocation);
    }

    const destination = routePreview.destination;

    const hasDifferentPoints = points.some(
      point =>
        Math.abs(point.latitude - destination.latitude) > 0.0001 ||
        Math.abs(point.longitude - destination.longitude) > 0.0001
    );

    if (!hasDifferentPoints) {
      mapRef.current?.animateToRegion(
        getMapRegion(destination, 500),
        250
      );

      return;
    }

    mapRef.current?.fitToCoordinates(points, {
      edgePadding: {
        top: 50,
        right: 40,
        bottom: 50,
        left: 40,
      },
      animated: false,
    });
  }, [
    mapReady,
    layoutReady,
    routePreview,
    userLocation,
  ]);

  return (
    <View
      style={styles.container}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;

        setLayoutReady(width > 0 && height > 0);
      }}
    >
      <NativeMapView
        ref={mapRef}
        style={styles.map}
        initialRegion={getMapRegion(center, radiusMeters)}
        showsCompass
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        onMapReady={() => setMapReady(true)}
        onPress={() => {
          if (!routePreview) {
            onClearSelection();
          }
        }}
        onRegionChangeComplete={region => {
          if (routePreview) return;

          const nextCenter = {
            latitude: region.latitude,
            longitude: region.longitude,
          };

          onCenterChange(nextCenter);
        }}
      >
        {/* Izris izračunane poti. */}
        {routePreview &&
          routePreview.coordinates.length > 1 && (
            <Polyline
              coordinates={routePreview.coordinates}
              strokeColor={routeColor}
              strokeWidth={5}
            />
          )}

        {/* Trenutna lokacija uporabnika. */}
        {userLocation && (
          <Marker
            coordinate={userLocation}
            anchor={{ x: 0.5, y: 0.5 }}
            accessibilityLabel="Tvoja lokacija"
            zIndex={1}
          >
            <View style={styles.userLocationOuter}>
              <View style={styles.userLocationInner} />
            </View>
          </Marker>
        )}

        {/* Ciljna lokacija pri prikazu poti. */}
        {routePreview && (
          <Marker
            coordinate={routePreview.destination}
            title="Ciljna lokacija"
            accessibilityLabel="Ciljna lokacija"
            pinColor={routeColor}
            zIndex={10}
          />
        )}

        {/* Označevalniki poslovalnic v običajnem načinu. */}
        {!routePreview && locations.map(location => {
          const selected =
            location.id === selectedLocationId;

          return (
            <Marker
              key={location.id}
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={selected ? 10 : 2}
              accessibilityLabel={
                `${location.businessName}, ` +
                `${location.activeOfferCount} ponudb`
              }
              onPress={event => {
                event.stopPropagation();
                onSelectLocation(location);
              }}
            >
              <View
                style={[
                  styles.marker,
                  selected && styles.selectedMarker,
                ]}
              >
                <AppIcon
                  name="store"
                  size={16}
                  color={
                    selected
                      ? colors.textInverse
                      : colors.primary
                  }
                />

                <Text
                  style={[
                    styles.markerCount,
                    selected && styles.selectedMarkerCount,
                  ]}
                >
                  {location.activeOfferCount}
                </Text>
              </View>
            </Marker>
          );
        })}
      </NativeMapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
  },

  map: {
    width: '100%',
    height: '100%',
  },

  marker: {
    minHeight: 34,
    minWidth: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    elevation: 3,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },

  selectedMarker: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  markerCount: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '700',
  },

  selectedMarkerCount: {
    color: colors.textInverse,
  },

  userLocationOuter: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },

  userLocationInner: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.success,
  },
});