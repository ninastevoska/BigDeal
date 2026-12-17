import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import NativeMapView, { Marker } from 'react-native-maps';

import { AppIcon } from '@/shared/components/AppIcon';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import type { MapViewProps } from '../mapTypes';

import { getMapRegion } from '../mapUtils';

export default function MapView({
  center,
  radiusMeters,
  locations,
  selectedLocationId,
  userLocation,
  onSelectLocation,
  onCenterChange,
  onClearSelection,
}: MapViewProps) {
  const mapRef = useRef<NativeMapView>(null);

  const { latitude, longitude } = center;

  // Ob spremembi območja ali radija premaknemo zemljevid.
  useEffect(() => {
    const region = getMapRegion(
      { latitude, longitude },
      radiusMeters
    );

    mapRef.current?.animateToRegion(region, 250);
  }, [latitude, longitude, radiusMeters]);

  return (
    <View style={styles.container}>
      <NativeMapView
        ref={mapRef}
        style={styles.map}
        initialRegion={getMapRegion(center, radiusMeters)}
        showsCompass
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        onPress={onClearSelection}
        onRegionChangeComplete={region => {
          const nextCenter = {
            latitude: region.latitude,
            longitude: region.longitude,
          };

          onCenterChange(nextCenter);
        }}
      >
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

        {locations.map(location => {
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
