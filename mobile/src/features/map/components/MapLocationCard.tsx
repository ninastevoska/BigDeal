import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type {
    MapLocation,
    MapOffer,
} from '@/data/repositories/buyerMapRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';
import { LoadingState } from '@/shared/components/LoadingState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import { formatDistance } from '../mapUtils';

import type {
    BottomSheetPosition,
} from '@/shared/components/BottomSheet';

type OfferRowProps = {
    offer: MapOffer;
    onPress: () => void;
    showBusinessName?: boolean;
};

type Props = {
    location: MapLocation;
    offers: MapOffer[];
    loading: boolean;
    error: boolean;
    sheetPosition?: BottomSheetPosition;
    onClose: () => void;
    onRetry: () => void;
    onOfferPress: (offer: MapOffer) => void;
    onShowAll: () => void;
    onDirections: () => void;
};

function formatPrice(price: number): string {
    return price.toLocaleString('sl-SI', {
        style: 'currency',
        currency: 'EUR',
    });
}

// Kompaktna vrstica ponudbe za kartico poslovalnice in seznam.
export function MapOfferRow({
    offer,
    onPress,
    showBusinessName = false,
}: OfferRowProps) {
    const [failedImageUrl, setFailedImageUrl] =
        useState<string | null>(null);

    const isPromotion = offer.type === 'PROMOTION';

    const hasImage =
        offer.imageUrl !== null &&
        failedImageUrl !== offer.imageUrl;

    const priceLabel = isPromotion
        ? offer.discountPercentage !== null
            ? `−${offer.discountPercentage} %`
            : 'Akcija v trgovini'
        : offer.discountedPrice !== null
            ? formatPrice(offer.discountedPrice)
            : 'Cena ni določena';

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`Poglej ponudbo ${offer.title}`}
            style={({ pressed }) => [
                styles.offerRow,
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.offerImageBox}>
                {hasImage ? (
                    <Image
                        source={{ uri: offer.imageUrl! }}
                        style={styles.offerImage}
                        resizeMode="cover"
                        onError={() => setFailedImageUrl(offer.imageUrl)}
                    />
                ) : (
                    <AppIcon
                        name={isPromotion ? 'tag' : 'shopping-bag'}
                        size={28}
                        color={colors.primary}
                    />
                )}
            </View>

            <View style={styles.offerContent}>
                <Text
                    style={styles.offerTitle}
                    numberOfLines={2}
                >
                    {offer.title}
                </Text>

                {showBusinessName && (
                    <Text
                        style={styles.secondaryText}
                        numberOfLines={1}
                    >
                        {offer.businessName}
                        {' · '}
                        {formatDistance(offer.distanceMeters)}
                    </Text>
                )}

                <View style={styles.priceRow}>
                    <Text style={styles.offerPrice}>
                        {priceLabel}
                    </Text>

                    {!isPromotion &&
                        offer.discountedPrice !== null &&
                        offer.originalPrice !== null &&
                        offer.originalPrice > offer.discountedPrice && (
                            <Text style={styles.originalPrice}>
                                {formatPrice(offer.originalPrice)}
                            </Text>
                        )}
                </View>

                {!isPromotion && offer.quantity === 0 && (
                    <Text style={styles.unavailable}>
                        Razprodano
                    </Text>
                )}
            </View>

            <AppIcon
                name="chevron-right"
                size={18}
                color={colors.textSecondary}
            />
        </Pressable>
    );
}


export default function MapLocationCard({
    location,
    offers,
    loading,
    error,
    onClose,
    onRetry,
    onOfferPress,
    onShowAll,
    onDirections,
    sheetPosition,
}: Props) {
    const distance = formatDistance(location.distanceMeters);

    const collapsed = sheetPosition === 'collapsed';
    const expanded = sheetPosition === 'expanded';

    const visibleOffers = expanded
        ? offers
        : offers.slice(0, 2);

    return (
        <View
            style={[
                styles.card,
                sheetPosition !== undefined && styles.sheetCard,
            ]}
        >
            <View style={styles.header}>
                <View style={styles.locationInfo}>
                    <Text
                        style={styles.locationTitle}
                        numberOfLines={collapsed ? 1 : undefined}
                    >
                        {location.businessName}
                    </Text>

                    {collapsed ? (
                        <Text style={styles.secondaryText}>
                            {location.activeOfferCount === 1
                                ? '1 ponudba'
                                : location.activeOfferCount === 2
                                    ? '2 ponudbi'
                                    : location.activeOfferCount <= 4
                                        ? `${location.activeOfferCount} ponudbe`
                                        : `${location.activeOfferCount} ponudb`}
                        </Text>
                    ) : (
                        <>
                            <View style={styles.addressRow}>
                                <AppIcon
                                    name="map-pin"
                                    size={16}
                                    color={colors.textSecondary}
                                />

                                <Text style={styles.address}>
                                    {location.streetAddress}, {location.city}
                                </Text>
                            </View>

                            {distance !== '' && (
                                <Text style={styles.secondaryText}>
                                    {distance} od središča iskanja
                                </Text>
                            )}
                        </>
                    )}
                </View>

                <IconButton
                    icon="x"
                    variant="ghost"
                    accessibilityLabel="Zapri poslovalnico"
                    onPress={onClose}
                />
            </View>

            {!collapsed && (
                <>
                    {loading ? (
                        <LoadingState message="Nalagam ponudbe..." />
                    ) : error ? (
                        <View style={styles.messageContainer}>
                            <Text style={styles.errorText}>
                                Ponudb ni bilo mogoče naložiti.
                            </Text>

                            <SecondaryButton
                                title="Poskusi ponovno"
                                size="compact"
                                onPress={onRetry}
                            />
                        </View>
                    ) : offers.length === 0 ? (
                        <Text style={styles.secondaryText}>
                            Trenutno ni ustreznih ponudb.
                        </Text>
                    ) : (
                        <View style={styles.offers}>
                            {visibleOffers.map(offer => (
                                <MapOfferRow
                                    key={offer.id}
                                    offer={offer}
                                    onPress={() => onOfferPress(offer)}
                                />
                            ))}

                            {!expanded && offers.length > 2 && (
                                <PrimaryButton
                                    title="Poglej vse ponudbe"
                                    onPress={onShowAll}
                                    fullWidth
                                />
                            )}
                        </View>
                    )}

                    <Pressable
                        onPress={onDirections}
                        accessibilityRole="button"
                        style={styles.directionsButton}
                    >
                        <AppIcon
                            name="navigation"
                            size={18}
                            color={colors.primary}
                        />

                        <Text style={styles.directionsLabel}>
                            Kako do tja?
                        </Text>
                    </Pressable>
                </>
            )}
        </View>
    );
}


const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.md,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.sm,
    },

    locationInfo: {
        flex: 1,
        minWidth: 0,
        gap: spacing.xs,
    },

    locationTitle: {
        ...typography.sectionTitle,
        color: colors.text,
    },
    sheetCard: {
        borderWidth: 0,
        borderRadius: radius.none,
        padding: spacing.sm,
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

    offers: {
        gap: spacing.sm,
    },

    offerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
    },

    offerImageBox: {
        width: 64,
        height: 64,
        borderRadius: radius.sm,
        overflow: 'hidden',
        backgroundColor: colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
    },

    offerImage: {
        width: '100%',
        height: '100%',
    },

    offerContent: {
        flex: 1,
        minWidth: 0,
        gap: spacing.xs,
    },

    offerTitle: {
        ...typography.cardTitle,
        color: colors.text,
    },

    secondaryText: {
        ...typography.caption,
        color: colors.textSecondary,
    },

    priceRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing.sm,
    },

    offerPrice: {
        ...typography.cardTitle,
        color: colors.primary,
        fontWeight: '700',
    },

    originalPrice: {
        ...typography.caption,
        color: colors.textSecondary,
        textDecorationLine: 'line-through',
    },

    unavailable: {
        ...typography.caption,
        color: colors.error,
    },

    directionsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        minHeight: 44,
    },

    directionsLabel: {
        ...typography.button,
        color: colors.primary,
    },

    messageContainer: {
        alignItems: 'center',
        gap: spacing.sm,
    },

    errorText: {
        ...typography.bodySmall,
        color: colors.error,
        textAlign: 'center',
    },

    pressed: {
        backgroundColor: colors.surfaceSecondary,
    },
});
