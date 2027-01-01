import { useCallback, useEffect, useState } from "react";

import {
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import {
    type BuyerCategory,
    type OfferDetails,
    publicCatalogRepository,
} from "@/data/repositories/publicCatalogRepository";

import type {
    MapCoordinates,
    MapLocation,
    MapOffer,
} from "@/data/repositories/buyerMapRepository";

import type {
    BuyerReservation,
} from "@/data/repositories/buyerReservationRepository";

import ReservableDetailsScreen from "@/features/offers/screens/ReservableDetails/ReservableDetailsScreen";
import PromotionDetailsScreen from "@/features/offers/screens/PromotionDetails/PromotionDetailsScreen";

import ReservationScreen from "@/features/reservations/screens/Reservation/ReservationScreen";
import ReservationConfirmationScreen from "@/features/reservations/screens/ReservationConfirmation/ReservationConfirmationScreen";

import { AppIcon } from "@/shared/components/AppIcon";
import { IconButton } from "@/shared/components/IconButton";
import { EmptyState } from "@/shared/components/EmptyState";
import { LoadingState } from "@/shared/components/LoadingState";
import { SecondaryButton } from "@/shared/components/SecondaryButton";

import { useUserLocation } from "@/shared/hooks/useUserLocation";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { radius } from "@/theme/radius";
import { typography } from "@/theme/typography";

import MapView from "../../components/MapView";
import MapFilters from "../../components/MapFilters";

import MapLocationCard, { MapOfferRow } from "../../components/MapLocationCard";

import { useMapLocations } from "../../hooks/useMapLocations";

import type { MapArea, MapDisplayMode, MapFilterValues } from "../../mapTypes";

import {
    buildMapQuery,
    coordinatesEqual,
    DEFAULT_MAP_AREA,
    DEFAULT_MAP_FILTERS,
} from "../../mapUtils";

import MapControls, {
    MapLegend,
    MapOverlayControls,
} from "../../components/MapControls";

import {
    BottomSheet,
    type BottomSheetPosition,
} from "@/shared/components/BottomSheet";

import { useRouter } from "expo-router";

type ConfirmedReservation = {
    reservation: BuyerReservation;
    offer: OfferDetails;
};

export default function MapScreen() {
    const { width, height } = useWindowDimensions();
    const router = useRouter();

    const isWide = width >= 900;

    const [sheetPosition, setSheetPosition] = useState<BottomSheetPosition>(
        "preview",
    );

    const [mapLayoutHeight, setMapLayoutHeight] = useState(0);

    const [center, setCenter] = useState<MapCoordinates>(
        DEFAULT_MAP_AREA.center,
    );

    const [pendingCenter, setPendingCenter] = useState<MapCoordinates | null>(
        null,
    );

    const [areaLabel, setAreaLabel] = useState(DEFAULT_MAP_AREA.name);

    const [selectedAreaId, setSelectedAreaId] = useState<string | null>(
        DEFAULT_MAP_AREA.id,
    );

    const [filters, setFilters] = useState<MapFilterValues>(
        DEFAULT_MAP_FILTERS,
    );

    const [displayMode, setDisplayMode] = useState<MapDisplayMode>("map");

    const [categories, setCategories] = useState<BuyerCategory[]>([]);

    const [categoriesError, setCategoriesError] = useState(false);

    const [categoriesVersion, setCategoriesVersion] = useState(0);

    const [selectedLocation, setSelectedLocation] = useState<
        MapLocation | null
    >(null);

    const [selectedOffer, setSelectedOffer] = useState<MapOffer | null>(null);

    const [reservationOfferId, setReservationOfferId] = useState<string | null>(
        null,
    );

    const [confirmedReservation, setConfirmedReservation] = useState<
        ConfirmedReservation | null
    >(null);

    const [directionsError, setDirectionsError] = useState("");

    const {
        location: userLocation,
        loading: locationLoading,
        error: locationError,
        requestLocation,
        clearError: clearLocationError,
    } = useUserLocation();

    const query = buildMapQuery(center, filters);

    const {
        locations,
        offers,
        loadingLocations,
        loadingOffers,
        locationsError,
        offersError,
        refresh,
    } = useMapLocations(
        query,
        selectedLocation,
        displayMode,
    );

    useEffect(() => {
        let cancelled = false;

        publicCatalogRepository.getCategories()
            .then((data) => {
                if (!cancelled) {
                    setCategories(data);
                    setCategoriesError(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setCategoriesError(true);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [categoriesVersion]);

    const clearSelection = useCallback(() => {
        setSelectedLocation(null);
        setDirectionsError("");
    }, []);

    const handleSelectLocation = useCallback(
        (location: MapLocation) => {
            setSelectedLocation(location);
            setSheetPosition("preview");
            setDirectionsError("");
        },
        [],
    );

    const handleCenterChange = useCallback(
        (nextCenter: MapCoordinates) => {
            setPendingCenter(
                coordinatesEqual(center, nextCenter) ? null : nextCenter,
            );
        },
        [center],
    );

    function changeArea(
        coordinates: MapCoordinates,
        label: string,
        areaId: string | null,
    ) {
        setCenter(coordinates);
        setAreaLabel(label);
        setSelectedAreaId(areaId);
        setPendingCenter(null);

        clearSelection();
        clearLocationError();
    }

    function handleSelectArea(area: MapArea) {
        changeArea(area.center, area.name, area.id);
    }

    async function handleLocate() {
        const coordinates = await requestLocation();

        if (coordinates) {
            changeArea(coordinates, "Moja lokacija", null);
            setDisplayMode("map");
        }
    }

    function handleSearchArea() {
        if (!pendingCenter) return;

        changeArea(
            pendingCenter,
            "Izbrano območje",
            null,
        );
    }

    function handleFiltersChange(
        nextFilters: MapFilterValues,
    ) {
        setFilters(nextFilters);
        clearSelection();
    }

    function handleDisplayModeChange(
        mode: MapDisplayMode,
    ) {
        setDisplayMode(mode);
        clearSelection();
    }

    function handleDirections(location: MapLocation) {
        setDirectionsError("");

        try {
            router.push({
                pathname: "/route",
                params: {
                    latitude: String(location.latitude),
                    longitude: String(location.longitude),
                    businessName: location.businessName,
                    address: `${location.streetAddress}, ${location.city}`,
                    offerKind: location.offerKind,
                },
            });
        } catch {
            setDirectionsError(
                "Prikaza poti ni bilo mogoče odpreti.",
            );
        }
    }

    function handleReservationSuccess(
        reservation: BuyerReservation,
        offer: OfferDetails,
    ) {
        setConfirmedReservation({
            reservation,
            offer,
        });

        setReservationOfferId(null);
        setSelectedOffer(null);
    }

    function returnToMap() {
        setConfirmedReservation(null);
        setReservationOfferId(null);
        setSelectedOffer(null);

        refresh();
    }

    const fixedMapLayout = !isWide && displayMode === "map";

    const mapHeight = Math.max(
        420,
        Math.min(650, height - 220),
    );

    const availableMapHeight = mapLayoutHeight || Math.max(220, height - 300);

    const expandedHeight = Math.max(
        0,
        availableMapHeight - 96,
    );

    const collapsedHeight = Math.min(116, expandedHeight);

    const previewHeight = Math.min(
        expandedHeight,
        Math.max(
            collapsedHeight,
            Math.round(expandedHeight * 0.68),
        ),
    );

    const sheetHeights = {
        collapsed: collapsedHeight,
        preview: previewHeight,
        expanded: expandedHeight,
    };

    // Obstoječi postopek rezervacije uporabljamo tudi iz zemljevida.
    if (confirmedReservation) {
        return (
            <ReservationConfirmationScreen
                reservation={confirmedReservation.reservation}
                offer={confirmedReservation.offer}
                onBackToOffers={returnToMap}
                onOpenReservations={() => {
                    returnToMap();
                    router.navigate("/reservations");
                }}
            />
        );
    }

    if (reservationOfferId !== null) {
        return (
            <ReservationScreen
                offerId={reservationOfferId}
                onBack={() => setReservationOfferId(null)}
                onSuccess={handleReservationSuccess}
            />
        );
    }

    if (selectedOffer?.type === "RESERVABLE") {
        return (
            <ReservableDetailsScreen
                offerId={selectedOffer.id}
                onBack={returnToMap}
                onReserve={setReservationOfferId}
            />
        );
    }

    if (selectedOffer?.type === "PROMOTION") {
        return (
            <PromotionDetailsScreen
                offerId={selectedOffer.id}
                onBack={returnToMap}
            />
        );
    }

    const locationCard = selectedLocation
        ? (
            <MapLocationCard
                location={selectedLocation}
                offers={offers}
                loading={loadingOffers}
                error={offersError}
                sheetPosition={isWide ? undefined : sheetPosition}
                onClose={clearSelection}
                onRetry={refresh}
                onOfferPress={setSelectedOffer}
                onShowAll={() => {
                    if (isWide) {
                        setDisplayMode("list");
                    } else {
                        setSheetPosition("expanded");
                    }
                }}
                onDirections={() => handleDirections(selectedLocation)}
            />
        )
        : null;

    const screenContent = (
        <View
            style={[
                styles.content,
                fixedMapLayout && styles.mobileContent,
            ]}
        >
            <Text style={styles.heading}>
                Zemljevid
            </Text>

            <MapControls
                areaLabel={areaLabel}
                selectedAreaId={selectedAreaId}
                displayMode={displayMode}
                onSelectArea={handleSelectArea}
                onDisplayModeChange={handleDisplayModeChange}
            />

            <MapFilters
                filters={filters}
                categories={categories}
                onChange={handleFiltersChange}
            />

            {categoriesError && (
                <View style={styles.messageCard}>
                    <Text style={styles.secondaryText}>
                        Kategorij ni bilo mogoče naložiti.
                    </Text>

                    <SecondaryButton
                        title="Poskusi ponovno"
                        size="compact"
                        onPress={() =>
                            setCategoriesVersion((version) => version + 1)}
                    />
                </View>
            )}

            {locationError && (
                <View style={styles.messageCard}>
                    <AppIcon
                        name="info"
                        size={20}
                        color={colors.primary}
                    />

                    <Text style={styles.messageText}>
                        {locationError}
                    </Text>

                    <IconButton
                        icon="x"
                        variant="ghost"
                        accessibilityLabel="Zapri obvestilo"
                        onPress={clearLocationError}
                    />
                </View>
            )}

            {directionsError !== "" && (
                <View style={styles.messageCard}>
                    <Text style={styles.errorText}>
                        {directionsError}
                    </Text>
                </View>
            )}

            {displayMode === "map"
                ? (
                    <>
                        <View
                            style={[
                                styles.mapLayout,
                                isWide
                                    ? styles.wideMapLayout
                                    : styles.mobileMapLayout,
                            ]}
                            onLayout={isWide ? undefined : (event) => {
                                setMapLayoutHeight(
                                    event.nativeEvent.layout.height,
                                );
                            }}
                        >
                            <View
                                style={[
                                    styles.mapContainer,
                                    isWide
                                        ? { height: mapHeight }
                                        : styles.mobileMapContainer,
                                ]}
                            >
                                <MapView
                                    center={center}
                                    radiusMeters={filters.radiusMeters}
                                    locations={locations}
                                    selectedLocationId={selectedLocation?.id ??
                                        null}
                                    userLocation={userLocation}
                                    onSelectLocation={handleSelectLocation}
                                    onCenterChange={handleCenterChange}
                                    onClearSelection={clearSelection}
                                />

                                {(isWide || !selectedLocation) && (
                                    <MapOverlayControls
                                        locationCount={locations.length}
                                        radiusMeters={filters.radiusMeters}
                                        loadingLocations={loadingLocations}
                                        locationLoading={locationLoading}
                                        hasPendingCenter={pendingCenter !==
                                            null}
                                        onLocate={handleLocate}
                                        onSearchArea={handleSearchArea}
                                    />
                                )}
                            </View>

                            {selectedLocation && (
                                isWide
                                    ? (
                                        <View style={styles.wideLocationPanel}>
                                            {locationCard}
                                        </View>
                                    )
                                    : (
                                        <View style={styles.sheetOverlay}>
                                            <BottomSheet
                                                position={sheetPosition}
                                                heights={sheetHeights}
                                                onPositionChange={setSheetPosition}
                                            >
                                                {locationCard}
                                            </BottomSheet>
                                        </View>
                                    )
                            )}
                        </View>
                        <MapLegend />
                        {locationsError
                            ? (
                                <EmptyState
                                    title="Napaka pri nalaganju"
                                    description="Poslovalnic ni bilo mogoče pridobiti."
                                    actionLabel="Poskusi ponovno"
                                    onAction={refresh}
                                />
                            )
                            : !loadingLocations &&
                                    locations.length === 0
                            ? (
                                <EmptyState
                                    title="Ni ponudb na tem območju"
                                    description="Spremeni filtre, območje ali iskalni radij."
                                />
                            )
                            : null}
                    </>
                )
                : (
                    <View style={styles.list}>
                        <View style={styles.listHeader}>
                            <View style={styles.listHeading}>
                                <Text style={styles.sectionTitle}>
                                    {selectedLocation?.businessName ??
                                        "Ponudbe v okolici"}
                                </Text>

                                {!loadingOffers && !offersError && (
                                    <Text style={styles.secondaryText}>
                                        Najdenih ponudb: {offers.length}
                                    </Text>
                                )}
                            </View>

                            {selectedLocation && (
                                <SecondaryButton
                                    title="Vse ponudbe"
                                    size="compact"
                                    onPress={clearSelection}
                                />
                            )}
                        </View>

                        {loadingOffers
                            ? <LoadingState message="Nalagam ponudbe..." />
                            : offersError
                            ? (
                                <EmptyState
                                    title="Napaka pri nalaganju"
                                    description="Ponudb ni bilo mogoče pridobiti."
                                    actionLabel="Poskusi ponovno"
                                    onAction={refresh}
                                />
                            )
                            : offers.length === 0
                            ? (
                                <EmptyState
                                    title="Ni ponudb"
                                    description="Poskusi spremeniti filtre ali območje."
                                />
                            )
                            : (
                                offers.map((offer) => (
                                    <MapOfferRow
                                        key={offer.id}
                                        offer={offer}
                                        showBusinessName={!selectedLocation}
                                        onPress={() => setSelectedOffer(offer)}
                                    />
                                ))
                            )}
                    </View>
                )}
        </View>
    );

    if (fixedMapLayout) {
        return (
            <View style={styles.container}>
                {screenContent}
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
        >
            {screenContent}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    content: {
        width: "100%",
        maxWidth: 1200,
        alignSelf: "center",
        padding: spacing.lg,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
    },

    heading: {
        ...typography.screenTitle,
        color: colors.text,
    },

    mapLayout: {
        gap: spacing.md,
    },

    wideMapLayout: {
        flexDirection: "row",
        alignItems: "flex-start",
    },

    mapContainer: {
        flexGrow: 1,
        minWidth: 0,
        overflow: "hidden",
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },

    mobileContent: {
        flex: 1,
        minHeight: 0,
        paddingBottom: spacing.sm,
    },

    mobileMapLayout: {
        flex: 1,
        minHeight: 0,
        gap: spacing.xs,
    },

    mobileMapContainer: {
        flex: 1,
        minHeight: 0,
    },

    wideLocationPanel: {
        width: 360,
    },

    list: {
        gap: spacing.sm,
    },

    listHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.sm,
    },

    listHeading: {
        flex: 1,
        minWidth: 0,
        gap: spacing.xs,
    },

    sectionTitle: {
        ...typography.sectionTitle,
        color: colors.text,
    },

    secondaryText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    messageCard: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },

    messageText: {
        ...typography.bodySmall,
        color: colors.text,
        flex: 1,
    },

    errorText: {
        ...typography.bodySmall,
        color: colors.error,
    },
    sheetOverlay: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1100,
    },
});
