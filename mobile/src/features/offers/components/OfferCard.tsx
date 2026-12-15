
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerOffer } from '@/data/repositories/publicCatalogRepository';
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

export function OfferCard({ offer, businessName, onPress,horizontal = false }: Props) {

  const isPromotion = offer.type === 'PROMOTION';
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [offer.imageUrl]);

  return (
    <Pressable
        style={[
            styles.card,
            horizontal && styles.horizontalCard,
            isPromotion && styles.promotionCard
        ]}
        onPress={onPress}
    >
      <View style={[styles.imageBox, isPromotion && styles.promotionImage]}>

        {offer.imageUrl && !imageFailed ? (
          <Image
            source={{ uri: offer.imageUrl }}
            style={styles.image}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text style={styles.placeholder}>🛍️</Text>
        )}

      </View>

      <View style={styles.content}>

        {offer.discountPercentage !== null && (
          <Text style={styles.discount}>
            -{offer.discountPercentage} %
          </Text>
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

          <View>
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

            <Text style={styles.quantity}>
              {offer.quantity === 0 ? 'Razprodano' : `Na zalogi: ${offer.quantity ?? 0}`}
            </Text>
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

  promotionCard: {
    width: '100%',
    flexDirection: 'row',
  },

  imageBox: {
    height: 110,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  promotionImage: {
    width: 110,
    height: 140,
  },

  image: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    fontSize: 36,
  },

  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },

  discount: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    backgroundColor: colors.accent,
    alignSelf: 'flex-start',
    padding: spacing.xs,
    borderRadius: radius.xs,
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
    color: colors.primary,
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

  quantity: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  horizontalCard: {
  width: 220,
    },
});
