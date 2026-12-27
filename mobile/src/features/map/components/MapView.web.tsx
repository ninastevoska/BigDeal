import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import type { MapLocation } from '@/data/repositories/buyerMapRepository';
import type { MapViewProps } from '../mapTypes';

import {
  getMapRegion,
  getMapMarkerAppearance,
  MAP_PIN_PATH,
} from '../mapUtils';

type MapResources = {
  leaflet: typeof Leaflet;
  map: Leaflet.Map;
};

function createLocationIcon(
  leaflet: typeof Leaflet,
  location: MapLocation,
  selected: boolean
): Leaflet.DivIcon {
  const appearance =
    getMapMarkerAppearance(location.offerKind);

  const width = selected ? 40 : 32;
  const height = selected ? 50 : 40;

  const symbol = appearance.paths
    .map(path => `<path d="${path}" />`)
    .join('');

  const svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${width}"
      height="${height}"
      viewBox="0 0 40 50"
      style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.2))"
      aria-hidden="true"
    >
      <path
        d="${MAP_PIN_PATH}"
        fill="${appearance.color}"
        stroke="#ffffff"
        stroke-width="${selected ? 3 : 2}"
      />

      <g
        fill="none"
        stroke="#ffffff"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        ${symbol}
      </g>
    </svg>
  `;

  return leaflet.divIcon({
    html: svg,
    className: '',
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 1],
  });
}

function createUserLocationIcon(
  leaflet: typeof Leaflet
): Leaflet.DivIcon {
  const outer = document.createElement('div');
  const inner = document.createElement('div');

  Object.assign(outer.style, {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    backgroundColor: colors.accentSoft,
    border: `2px solid ${colors.surface}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
  });

  Object.assign(inner.style, {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    backgroundColor: colors.success,
  });

  outer.appendChild(inner);

  return leaflet.divIcon({
    html: outer,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// Označevalnik ciljne lokacije pri prikazu poti.
function createDestinationIcon(
  leaflet: typeof Leaflet,
  color: string
): Leaflet.DivIcon {
  const svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="36"
      height="45"
      viewBox="0 0 40 50"
      aria-hidden="true"
    >
      <path
        d="${MAP_PIN_PATH}"
        fill="${color}"
        stroke="#ffffff"
        stroke-width="2"
      />

      <circle
        cx="20"
        cy="20"
        r="6"
        fill="#ffffff"
      />
    </svg>
  `;

  return leaflet.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 45],
    iconAnchor: [18, 44],
  });
}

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
  const containerRef = useRef<HTMLDivElement>(null);

  const [resources, setResources] =
    useState<MapResources | null>(null);

  const [error, setError] = useState(false);

  const { latitude, longitude } = center;

  // Leaflet uporablja brskalniški DOM, zato ga uvozimo
  // šele po namestitvi komponente v brskalniku.
  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    let observer: ResizeObserver | null = null;

    async function initializeMap() {
      try {
        const leaflet = await import('leaflet');

        const container = containerRef.current;

        if (cancelled || !container) return;

        map = leaflet.map(container, {
          zoomControl: false,
        });

        map.attributionControl.setPosition('topleft');

        leaflet.control.zoom({
          position: 'topright',
        }).addTo(map);

        leaflet.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">' +
              'OpenStreetMap contributors</a>',
          }
        ).addTo(map);

        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(() => {
            map?.invalidateSize();
          });

          observer.observe(container);
        }

        setResources({
          leaflet,
          map,
        });
      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    }

    void initializeMap();

    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
    };
  }, []);

  // Nastavimo vidno območje zemljevida.
  useEffect(() => {
    if (!resources) return;

    const { leaflet, map } = resources;

    if (routePreview) {
      const points: Leaflet.LatLngTuple[] =
        routePreview.coordinates.map(point => [
          point.latitude,
          point.longitude,
        ]);

      points.push([
        routePreview.destination.latitude,
        routePreview.destination.longitude,
      ]);

      if (userLocation) {
        points.push([
          userLocation.latitude,
          userLocation.longitude,
        ]);
      }

      // Prikažemo celotno pot in obe lokaciji.
      map.fitBounds(
        leaflet.latLngBounds(points),
        {
          padding: [40, 40],
          maxZoom: 17,
          animate: false,
        }
      );

      return;
    }

    // Običajni način iskanja ponudb.
    const region = getMapRegion(
      { latitude, longitude },
      radiusMeters
    );

    map.fitBounds(
      [
        [
          region.latitude - region.latitudeDelta / 2,
          region.longitude - region.longitudeDelta / 2,
        ],
        [
          region.latitude + region.latitudeDelta / 2,
          region.longitude + region.longitudeDelta / 2,
        ],
      ],
      {
        animate: false,
      }
    );
  }, [
    resources,
    latitude,
    longitude,
    radiusMeters,
    routePreview,
    userLocation,
  ]);

  // Dogodke iskanja potrebujemo samo v običajnem načinu.
  useEffect(() => {
    if (!resources || routePreview) return;

    const { map } = resources;

    function handleMove() {
      const position = map.getCenter();

      const nextCenter = {
        latitude: position.lat,
        longitude: position.lng,
      };

      onCenterChange(nextCenter);
    }

    map.on('moveend', handleMove);
    map.on('click', onClearSelection);

    return () => {
      map.off('moveend', handleMove);
      map.off('click', onClearSelection);
    };
  }, [
    resources,
    latitude,
    longitude,
    onCenterChange,
    onClearSelection,
    routePreview,
  ]);

  // Pot in ciljno lokacijo hranimo v ločenem sloju.
  useEffect(() => {
    if (!resources || !routePreview) return;

    const { leaflet, map } = resources;
    const routeColor =
      getMapMarkerAppearance(routePreview.offerKind).color;
    const layer = leaflet.layerGroup().addTo(map);

    const points: Leaflet.LatLngTuple[] =
      routePreview.coordinates.map(point => [
        point.latitude,
        point.longitude,
      ]);

    if (points.length > 1) {
      leaflet.polyline(points, {
        color: routeColor,
        weight: 5,
        opacity: 1,
        interactive: false,
      }).addTo(layer);
    }

    leaflet.marker(
      [
        routePreview.destination.latitude,
        routePreview.destination.longitude,
      ],
      {
        icon: createDestinationIcon(leaflet, routeColor),
        title: 'Ciljna lokacija',
        alt: 'Ciljna lokacija',
        zIndexOffset: 1000,
        interactive: false,
      }
    ).addTo(layer);

    return () => {
      layer.remove();
    };
  }, [
    resources,
    routePreview,
  ]);

  // Ob spremembi rezultatov osvežimo označevalnike.
  useEffect(() => {
    if (!resources) return;

    const { leaflet, map } = resources;

    const layer = leaflet.layerGroup().addTo(map);

    // Pri prikazu poti druge poslovalnice niso potrebne.
    if (!routePreview) {
      for (const location of locations) {
        const selected =
          location.id === selectedLocationId;

        const marker = leaflet.marker(
          [location.latitude, location.longitude],
          {
            icon: createLocationIcon(
              leaflet,
              location,
              selected
            ),
            title:
              `${location.businessName}, ` +
              `${location.activeOfferCount} ponudb`,
            zIndexOffset: selected ? 1000 : 0,
            bubblingMouseEvents: false,
            keyboard: true,
          }
        );

        marker.on('click', () => {
          onSelectLocation(location);
        });

        marker.addTo(layer);
      }
    }

    if (userLocation) {
      leaflet.marker(
        [userLocation.latitude, userLocation.longitude],
        {
          icon: createUserLocationIcon(leaflet),
          title: 'Tvoja lokacija',
          interactive: false,
        }
      ).addTo(layer);
    }

    return () => {
      layer.remove();
    };
  }, [
    resources,
    locations,
    selectedLocationId,
    userLocation,
    onSelectLocation,
    routePreview,
  ]);

  return (
    <View style={styles.container}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          inset: 0,
        }}
      />

      {(!resources || error) && (
        <View style={styles.status}>
          <Text style={styles.statusText}>
            {error
              ? 'Zemljevida ni bilo mogoče naložiti.'
              : 'Nalagam zemljevid...'}
          </Text>
        </View>
      )}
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

  status: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
  },

  statusText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});