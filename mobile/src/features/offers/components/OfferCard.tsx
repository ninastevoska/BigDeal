import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type Props = {
  offer: BuyerOffer;
  businessName: string;
  onPress: () => void;
  horizontal?: boolean;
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
        color={isPromotion ? colors.mapPromotion : colors.primary}
      />
    </View>
  );
}

export function OfferCard({
  offer,
  businessName,
  onPress,
  horizontal = false,
}: Props) {
  const isPromotion = offer.type === 'PROMOTION';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={offer.title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.horizontalCard,
        isPromotion && styles.promotionCard,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.imageBox,
          isPromotion && styles.promotionImage,
        ]}
      >
        <OfferImage
          key={offer.imageUrl}
          imageUrl={offer.imageUrl}
          isPromotion={isPromotion}
        />
      </View>

      <View style={styles.content}>
        {offer.discountPercentage !== null && (
          <View style={styles.discountBadge}>
            <Text style={styles.discount}>
              -{offer.discountPercentage} %
            </Text>
          </View>
        )}

        <Text style={styles.title}>
          {offer.title}
        </Text>

        <Text style={styles.business} numberOfLines={1}>
          {businessName}
        </Text>

        {isPromotion ? (
          <Text style={styles.promotionText}>
            Akcija v trgovini
          </Text>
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
                  offer.quantity === 0 && styles.soldOutDot,
                ]}
              />

              <Text style={styles.quantity}>
                {offer.quantity === 0
                  ? 'Razprodano'
                  : `Na zalogi: ${offer.quantity ?? 0}`}
              </Text>
            </View>
          </View>
        )}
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

  horizontalCard: {
    width: 220,
  },

  promotionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  pressed: {
    opacity: 0.8,
  },

  imageBox: {
    height: 126,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  promotionImage: {
    width: 110,
    height: 'auto',
    minHeight: 128,
    backgroundColor: '#F4D9BD',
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

  discountBadge: {
    backgroundColor: colors.accentSoft,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },

  discount: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },

  title: {
    ...typography.cardTitle,
    color: colors.text,
  },

  business: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  promotionText: {
    ...typography.bodySmall,
    color: colors.mapPromotion,
    marginTop: spacing.xs,
  },

  priceSection: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  price: {
    ...typography.price,
    color: colors.primary,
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
    backgroundColor: colors.success,
  },

  soldOutDot: {
    backgroundColor: colors.error,
  },

  quantity: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});