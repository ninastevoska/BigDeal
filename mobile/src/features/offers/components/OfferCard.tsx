import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type OfferCardLayout = 'carousel' | 'grid' | 'list';

type Props = {
  offer: BuyerOffer;
  businessName: string;
  onPress: () => void;
  layout?: OfferCardLayout;
  width?: number;
};

function formatPrice(price: number) {
  return price.toFixed(2).replace('.', ',') + ' €';
}

function OfferImage({
  imageUrl,
  isPromotion,
}: {
  imageUrl: string | null;
  isPromotion: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  if (imageUrl && !imageFailed) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={styles.image}
        resizeMode="cover"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <View
      testID="offer-image-placeholder"
      style={styles.placeholder}
    >
      <AppIcon
        name={isPromotion ? 'tag' : 'shopping-bag'}
        size={36}
        color={
          isPromotion
            ? colors.offerPromotion
            : colors.offerReservable
        }
      />
    </View>
  );
}

export function OfferCard({
  offer,
  businessName,
  onPress,
  layout = 'grid',
  width,
}: Props) {
  const isPromotion = offer.type === 'PROMOTION';
  const isSoldOut = offer.quantity === 0;

  const accentColor = isPromotion
    ? colors.offerPromotion
    : colors.offerReservable;

  const actionLabel = isPromotion
    ? 'Poglej akcijo'
    : isSoldOut || offer.quantity === null
      ? 'Poglej ponudbo'
      : 'Rezerviraj';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={offer.title}
      accessibilityHint={actionLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        layout === 'carousel' && styles.carouselCard,
        layout === 'list' && styles.listCard,
        layout === 'grid' && width !== undefined && { width },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.imageBox,
          layout === 'carousel' && styles.carouselImage,
          layout === 'list' && styles.listImage,
          {
            backgroundColor: isPromotion
              ? colors.offerPromotionSoft
              : colors.offerReservableSoft,
          },
        ]}
      >
        <OfferImage
          key={offer.imageUrl}
          imageUrl={offer.imageUrl}
          isPromotion={isPromotion}
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>
          {offer.title}
        </Text>

        <Text
          style={styles.business}
          numberOfLines={1}
        >
          {businessName}
        </Text>

        {isPromotion ? (
          <View style={styles.promotionSection}>
            {offer.discountPercentage !== null ? (
              <Text style={styles.promotionDiscount}>
                -{offer.discountPercentage} %
              </Text>
            ) : (
              <Text style={styles.promotionDiscount}>
                Akcija
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.priceSection}>
            <View style={styles.priceRow}>
              <Text style={styles.price}>
                {offer.discountedPrice !== null
                  ? formatPrice(offer.discountedPrice)
                  : 'Cena ni določena'}
              </Text>

              {offer.originalPrice !== null && (
                <Text style={styles.oldPrice}>
                  {formatPrice(offer.originalPrice)}
                </Text>
              )}
            </View>

            <View style={styles.stockRow}>
              <View
                style={[
                  styles.stockDot,
                  isSoldOut && styles.soldOutDot,
                  offer.quantity === null &&
                  styles.unknownStockDot,
                ]}
              />

              <Text style={styles.quantity}>
                {isSoldOut
                  ? 'Razprodano'
                  : offer.quantity === null
                    ? 'Preveri zalogo'
                    : `Na zalogi: ${offer.quantity}`}
              </Text>
            </View>
          </View>
        )}

        {/* Kartica je ena klikljiva površina brez gnezdenih gumbov. */}
        <View
          style={[
            styles.cardAction,
            {
              backgroundColor:
                offer.type === 'PROMOTION'
                  ? colors.offerPromotionAction
                  : colors.offerReservableAction,
            },
          ]}
        >
          <Text style={styles.cardActionText}>
            {actionLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },

  carouselCard: {
    width: 220,
  },

  listCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  pressed: {
    opacity: 0.8,
  },

  imageBox: {
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  carouselImage: {
    height: 144,
  },

  listImage: {
    width: 110,
    height: 'auto',
    minHeight: 144,
  },

  image: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },

  title: {
    ...typography.cardTitle,
    color: colors.text,
  },

  business: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  promotionSection: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },

  promotionDiscount: {
    ...typography.price,
    color: colors.offerPromotion,
  },

  priceSection: {
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },

  price: {
    ...typography.price,
    color: colors.offerReservable,
  },

  oldPrice: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },

  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  stockDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.offerReservable,
  },

  soldOutDot: {
    backgroundColor: colors.error,
  },

  unknownStockDot: {
    backgroundColor: colors.textSecondary,
  },

  quantity: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  action: {
    marginTop: 'auto',
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionText: {
    ...typography.bodySmall,
    fontWeight: '600',
    textAlign: 'center',
  },

  cardAction: {
    minHeight: 32,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },

  cardActionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});