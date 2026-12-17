import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    Platform
} from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';
import { CategoryChip } from '@/shared/components/CategoryChip';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import type { MapArea, MapDisplayMode } from '../mapTypes';

import {
    MAP_AREAS,
    formatDistance,
    getMapMarkerAppearance,
} from '../mapUtils';

import type {
    MapLocationKind,
} from '@/data/repositories/buyerMapRepository';

type Props = {
    areaLabel: string;
    selectedAreaId: string | null;
    displayMode: MapDisplayMode;
    onSelectArea: (area: MapArea) => void;
    onDisplayModeChange: (mode: MapDisplayMode) => void;
};

type OverlayProps = {
    locationCount: number;
    radiusMeters: number;
    loadingLocations: boolean;
    locationLoading: boolean;
    hasPendingCenter: boolean;
    onLocate: () => void;
    onSearchArea: () => void;
};

export default function MapControls({
    areaLabel,
    selectedAreaId,
    displayMode,
    onSelectArea,
    onDisplayModeChange,
}: Props) {
    const [expanded, setExpanded] = useState(false);

    const isMap = displayMode === 'map';

    return (
        <View style={styles.container}>
            <View style={styles.toolbar}>
                <Pressable
                    style={styles.areaButton}
                    accessibilityRole="button"
                    accessibilityLabel="Izberi območje"
                    accessibilityState={{ expanded }}
                    onPress={() => setExpanded(value => !value)}
                >
                    <AppIcon
                        name="map-pin"
                        size={18}
                        color={colors.primary}
                    />

                    <Text style={styles.areaLabel}>
                        {areaLabel}
                    </Text>

                    <AppIcon
                        name="chevron-down"
                        size={16}
                    />
                </Pressable>

                <Pressable
                    style={styles.modeButton}
                    accessibilityRole="button"
                    onPress={() =>
                        onDisplayModeChange(isMap ? 'list' : 'map')
                    }
                >
                    <AppIcon
                        name={isMap ? 'list' : 'map'}
                        size={20}
                        color={colors.primary}
                    />

                    <Text style={styles.modeLabel}>
                        {isMap ? 'Seznam' : 'Zemljevid'}
                    </Text>
                </Pressable>
            </View>

            {expanded && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.areaOptions}
                >
                    {MAP_AREAS.map(area => (
                        <CategoryChip
                            key={area.id}
                            label={area.name}
                            selected={selectedAreaId === area.id}
                            onPress={() => {
                                onSelectArea(area);
                                setExpanded(false);
                            }}
                        />
                    ))}
                </ScrollView>
            )}
        </View>
    );
}

function formatLocationCount(count: number): string {
    const lastTwoDigits = count % 100;

    if (lastTwoDigits === 1) {
        return `${count} poslovalnica`;
    }

    if (lastTwoDigits === 2) {
        return `${count} poslovalnici`;
    }

    if (lastTwoDigits === 3 || lastTwoDigits === 4) {
        return `${count} poslovalnice`;
    }

    return `${count} poslovalnic`;
}

// Kontrolni elementi nad interaktivnim zemljevidom.
export function MapOverlayControls({
    locationCount,
    radiusMeters,
    loadingLocations,
    locationLoading,
    hasPendingCenter,
    onLocate,
    onSearchArea,
}: OverlayProps) {
    return (
        <View
            style={styles.overlay}
            pointerEvents="box-none"
        >
            <View style={styles.resultsBadge}>
                <Text style={styles.resultsText}>
                    {loadingLocations
                        ? 'Nalagam...'
                        : formatLocationCount(locationCount)}
                </Text>

                <Text style={styles.radiusText}>
                    {formatDistance(radiusMeters)}
                </Text>
            </View>

            {hasPendingCenter && (
                <View
                    style={styles.searchAreaContainer}
                    pointerEvents="box-none"
                >
                    <Pressable
                        onPress={onSearchArea}
                        accessibilityRole="button"
                        style={styles.searchAreaButton}
                    >
                        <AppIcon
                            name="search"
                            size={17}
                            color={colors.textInverse}
                        />

                        <Text style={styles.searchAreaText}>
                            Išči na tem območju
                        </Text>
                    </Pressable>
                </View>
            )}

            <View style={styles.locationButton}>
                <IconButton
                    icon="locate-fixed"
                    accessibilityLabel={
                        locationLoading
                            ? 'Pridobivam lokacijo'
                            : 'Prikaži trenutno lokacijo'
                    }
                    disabled={locationLoading}
                    onPress={onLocate}
                />
            </View>
        </View>
    );
}
export function MapLegend() {
    const kinds: MapLocationKind[] = [
        'RESERVABLE',
        'PROMOTION',
        'MIXED',
    ];

    return (
        <View style={styles.legend}>
            {kinds.map(kind => {
                const appearance = getMapMarkerAppearance(kind);

                return (
                    <View key={kind} style={styles.legendItem}>
                        <View
                            style={[
                                styles.legendDot,
                                { backgroundColor: appearance.color },
                            ]}
                        />

                        <Text style={styles.legendLabel}>
                            {appearance.label}
                        </Text>
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: spacing.sm,
    },

    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },

    areaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        minHeight: 40,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.full,
        backgroundColor: colors.surface,
    },

    areaLabel: {
        ...typography.bodySmall,
        color: colors.text,
        fontWeight: '600',
    },

    modeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        padding: spacing.sm,
        minHeight: 40,
    },

    modeLabel: {
        ...typography.bodySmall,
        color: colors.primary,
        fontWeight: '600',
    },

    areaOptions: {
        gap: spacing.sm,
    },

    overlay: {
        ...StyleSheet.absoluteFill,
        zIndex: 1000,
    },

    resultsBadge: {
        position: 'absolute',
        top: Platform.OS === 'web' ? spacing.xxl : spacing.md,
        left: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
    },

    resultsText: {
        ...typography.bodySmall,
        color: colors.text,
        fontWeight: '600',
    },

    radiusText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    searchAreaContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: spacing.xxxl + spacing.xl,
        alignItems: 'center',
    },

    searchAreaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        minHeight: 44,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.full,
        backgroundColor: colors.primary,
    },

    searchAreaText: {
        ...typography.bodySmall,
        color: colors.textInverse,
        fontWeight: '600',
    },

    locationButton: {
        position: 'absolute',
        right: spacing.md,
        bottom: spacing.xxxl,
    },
    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing.md,
    },

    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },

    legendDot: {
        width: 10,
        height: 10,
        borderRadius: radius.full,
    },

    legendLabel: {
        ...typography.caption,
        color: colors.textSecondary,
    },
});
