import { useState } from 'react';

import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import {
  formatPrice,
  formatQuantity,
  formatPickupDate,
  formatPickupInterval,
} from '../reservationFormatters';

type Props = {
  offerTitle: string;
  imageUrl: string | null;
  quantity: number;

  businessName: string;
  locationName: string;
  address: string;

  pickupStartsAt: string;
  pickupEndsAt: string;

  totalPrice: number;
  currency: string;

  active: boolean;
  onDirections?: () => void;
};

function OfferThumbnail({
  url,
  title,
}: {
  url: string | null;
  title: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <View style={[styles.image, styles.imagePlaceholder]}>
        <AppIcon
          name="shopping-bag"
          size={28}
          color={colors.primary}
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: url }}
      style={styles.image}
      resizeMode="cover"
      accessibilityLabel={title}
      onError={() => setFailed(true)}
    />
  );
}

export function ReservationDetailsCard({
  offerTitle,
  imageUrl,
  quantity,
  businessName,
  locationName,
  address,
  pickupStartsAt,
  pickupEndsAt,
  totalPrice,
  currency,
  active,
  onDirections,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <OfferThumbnail
          key={imageUrl ?? offerTitle}
          url={imageUrl}
          title={offerTitle}
        />

        <View style={styles.info}>
          <Text style={styles.value}>
            {offerTitle}
          </Text>

          <Text style={styles.secondaryText}>
            {formatQuantity(quantity)}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.icon}>
          <AppIcon
            name="calendar-days"
            size={20}
            color={colors.primary}
          />
        </View>

        <View style={styles.info}>
          <Text style={styles.caption}>
            Termin prevzema
          </Text>

          <Text style={styles.value}>
            {formatPickupDate(pickupStartsAt)}
          </Text>

          <Text style={styles.secondaryText}>
            {formatPickupInterval(pickupStartsAt, pickupEndsAt)}
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.icon}>
          <AppIcon
            name="map-pin"
            size={20}
            color={colors.primary}
          />
        </View>

        <View style={styles.info}>
          <Text style={styles.caption}>
            Lokacija prevzema
          </Text>

          <Text style={styles.value}>
            {businessName}
          </Text>

          {locationName !== businessName && (
            <Text style={styles.secondaryText}>
              {locationName}
            </Text>
          )}

          <Text style={styles.secondaryText}>
            {address || 'Naslov ni na voljo'}
          </Text>
        </View>
      </View>

      {active && onDirections && (
        <Pressable
          accessibilityRole="button"
          onPress={onDirections}
          style={({ pressed }) => [
            styles.directionsButton,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon
            name="navigation"
            size={18}
            color={colors.offerReservableAction}
          />

          <Text style={styles.directionsText}>
            Kako do tja?
          </Text>
        </Pressable>
      )}

      <View style={styles.divider} />

      <View style={styles.totalRow}>
        <View style={styles.info}>
          <Text style={styles.value}>
            {active ? 'Skupaj za plačilo' : 'Vrednost rezervacije'}
          </Text>

          {active && (
            <Text style={styles.caption}>
              Plačilo ob osebnem prevzemu
            </Text>
          )}
        </View>

        <Text style={styles.totalPrice}>
          {formatPrice(totalPrice, currency)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },

  image: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
  },

  imagePlaceholder: {
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  info: {
    flex: 1,
    gap: spacing.xs,
  },

  value: {
    ...typography.cardTitle,
    color: colors.text,
  },

  secondaryText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  totalPrice: {
    ...typography.price,
    color: colors.primary,
  },

  directionsButton: {
    minHeight: 40,
    borderWidth: 1,
    borderColor: colors.offerReservableAction,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
  },

  directionsText: {
    ...typography.bodySmall,
    fontWeight: '500',
    color: colors.offerReservableAction,
  },

  pressed: {
    opacity: 0.75,
  },
});