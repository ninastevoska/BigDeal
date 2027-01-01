import { useCallback, useState } from "react";

import { FlatList, StyleSheet, Text, View } from "react-native";

import { useFocusEffect } from "expo-router";

import {
    buyerReservationRepository,
    type MyReservation,
} from "@/data/repositories/buyerReservationRepository";

import { CategoryChip } from "@/shared/components/CategoryChip";
import { IconButton } from "@/shared/components/IconButton";
import { LoadingState } from "@/shared/components/LoadingState";
import { EmptyState } from "@/shared/components/EmptyState";

import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";

import { ReservationCard } from "../../components/ReservationCard";

export type ReservationFilter = "active" | "past";

type Props = {
    filter: ReservationFilter;
    onFilterChange: (filter: ReservationFilter) => void;
    onOpenReservation: (reservation: MyReservation) => void;
    onExploreOffers: () => void;
    onOpenOffer: (offerId: string) => void;
};

export default function MyReservationsScreen({
    filter,
    onFilterChange,
    onOpenReservation,
    onExploreOffers,
    onOpenOffer,
}: Props) {
    const [reservations, setReservations] = useState<MyReservation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    // Rezervacije osvežimo ob vsakem ponovnem odprtju zavihka.
    useFocusEffect(
        useCallback(() => {
            let active = true;

            setLoading(true);
            setError(false);

            buyerReservationRepository
                .getMyReservations()
                .then((data) => {
                    if (active) {
                        setReservations(data);
                    }
                })
                .catch(() => {
                    if (active) {
                        setError(true);
                    }
                })
                .finally(() => {
                    if (active) {
                        setLoading(false);
                    }
                });

            return () => {
                active = false;
            };
        }, [reloadKey]),
    );

    function reload() {
        setReloadKey((key) => key + 1);
    }

    // Aktivne rezervacije: najbližji termin prevzema je prvi.
    const activeReservations = reservations
        .filter((reservation) => reservation.status === "CONFIRMED")
        .sort(
            (a, b) =>
                new Date(a.pickupStartsAt).getTime() -
                new Date(b.pickupStartsAt).getTime(),
        );

    // Pretekle rezervacije: najnovejši termini so na vrhu.
    const pastReservations = reservations
        .filter((reservation) => reservation.status !== "CONFIRMED")
        .sort(
            (a, b) =>
                new Date(b.pickupStartsAt).getTime() -
                new Date(a.pickupStartsAt).getTime(),
        );

    const visibleReservations = filter === "active"
        ? activeReservations
        : pastReservations;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <Text style={styles.title}>
                        Rezervacije
                    </Text>

                    <IconButton
                        icon="refresh-cw"
                        accessibilityLabel="Osveži rezervacije"
                        onPress={reload}
                        disabled={loading}
                        variant="ghost"
                        iconSize={20}
                    />
                </View>

                <View style={styles.filters}>
                    <CategoryChip
                        label={loading || error
                            ? "Aktivne"
                            : `Aktivne (${activeReservations.length})`}
                        selected={filter === "active"}
                        onPress={() => onFilterChange("active")}
                        style={styles.filter}
                    />

                    <CategoryChip
                        label="Pretekle"
                        selected={filter === "past"}
                        onPress={() => onFilterChange("past")}
                        style={styles.filter}
                    />
                </View>
            </View>

            {loading
                ? (
                    <LoadingState
                        message="Nalaganje rezervacij ..."
                        fullScreen
                    />
                )
                : error
                ? (
                    <EmptyState
                        title="Rezervacije niso na voljo"
                        description="Rezervacij trenutno ni bilo mogoče naložiti."
                        actionLabel="Poskusi znova"
                        onAction={reload}
                    />
                )
                : (
                    <FlatList
                        data={visibleReservations}
                        keyExtractor={(reservation) => reservation.id}
                        contentContainerStyle={styles.list}
                        showsVerticalScrollIndicator={false}
                        refreshing={loading}
                        onRefresh={reload}
                        renderItem={({ item }) => (
                            <ReservationCard
                                reservation={item}
                                onPress={() => onOpenReservation(item)}
                                onOpenOffer={() => onOpenOffer(item.offerId)}
                            />
                        )}
                        ItemSeparatorComponent={() => (
                            <View style={styles.separator} />
                        )}
                        ListEmptyComponent={filter === "active"
                            ? (
                                <EmptyState
                                    title="Nimaš aktivnih rezervacij"
                                    description="Odkrij lokalne ugodnosti in rezerviraj izdelke za osebni prevzem."
                                    actionLabel="Odkrij ponudbe"
                                    onAction={onExploreOffers}
                                />
                            )
                            : (
                                <EmptyState
                                    title="Nimaš preteklih rezervacij"
                                    description="Tukaj bodo prikazane tvoje zaključene, preklicane in potekle rezervacije."
                                />
                            )}
                    />
                )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },

    header: {
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: spacing.md,
        gap: spacing.md,
    },

    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    title: {
        ...typography.screenTitle,
        color: colors.text,
    },

    filters: {
        flexDirection: "row",
        gap: spacing.sm,
    },

    filter: {
        flex: 1,
    },

    list: {
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.xxxl,
    },

    separator: {
        height: spacing.md,
    },
});
