import { useState } from 'react';

import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {
  MyReservation,
} from '@/data/repositories/buyerReservationRepository';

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

import { ReservationStatusBadge } from './ReservationStatusBadge';

type Props = {
  reservation: MyReservation;
  onPress: () => void;
  onOpenOffer: () => void;
};

// Fotografija rezerviranega izdelka z nadomestnim prikazom.
function ReservationImage({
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

export function ReservationCard({
  reservation,
  onPress,
  onOpenOffer,
}: Props) {
  const isActive = reservation.status === 'CONFIRMED';

    return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isActive
            ? `Pokaži QR-kodo za ${reservation.offerTitle}`
            : `Podrobnosti rezervacije ${reservation.offerTitle}`
        }
        onPress={onPress}
        style={({ pressed }) => [
          styles.cardContent,
          pressed && styles.pressed,
        ]}
      >
      {!isActive && (
        <View style={styles.statusRow}>
          <ReservationStatusBadge
            status={reservation.status}
          />

          <Text style={styles.secondaryText}>
            {formatPickupDate(reservation.pickupStartsAt)}
          </Text>
        </View>
      )}

      <View style={styles.offerRow}>
        {isActive && (
          <ReservationImage
            key={reservation.imageUrl ?? reservation.id}
            url={reservation.imageUrl}
            title={reservation.offerTitle}
          />
        )}

        <View style={styles.offerInfo}>
          <Text style={styles.title} numberOfLines={2}>
            {reservation.offerTitle}
          </Text>

          <Text style={styles.secondaryText}>
            {reservation.businessName}
          </Text>

          <Text style={styles.secondaryText}>
            {formatQuantity(reservation.quantity)}
          </Text>

          <Text
            style={[
              styles.price,
              !isActive && styles.pastPrice,
            ]}
          >
            {formatPrice(
              reservation.totalPrice,
              reservation.currency
            )}
          </Text>
        </View>

        {!isActive && (
          <AppIcon
            name="chevron-right"
            size={20}
            color={colors.textSecondary}
          />
        )}
      </View>

      {isActive && (
        <>
          <View style={styles.divider} />

          <View style={styles.pickupRow}>
            <AppIcon
              name="calendar-days"
              size={22}
              color={colors.primary}
            />

            <View style={styles.pickupInfo}>
              <Text style={styles.pickupDate}>
                {formatPickupDate(reservation.pickupStartsAt)}
              </Text>

              <Text style={styles.secondaryText}>
                {formatPickupInterval(
                  reservation.pickupStartsAt,
                  reservation.pickupEndsAt
                )}
              </Text>
            </View>
          </View>

          <View style={styles.qrButton}>
            <AppIcon
              name="qr-code"
              size={18}
              color={colors.textInverse}
            />

            <Text style={styles.qrButtonText}>
              Pokaži QR-kodo
            </Text>
          </View>
        </>
      )}
      </Pressable>

      {!isActive && (
        <>
          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Poglej ponudbo ${reservation.offerTitle}`}
            onPress={onOpenOffer}
            style={({ pressed }) => [
              styles.offerLink,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.offerLinkText}>
              Poglej ponudbo
            </Text>

            <AppIcon
              name="arrow-right"
              size={18}
              color={colors.offerReservableAction}
            />
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },

  pressed: {
    opacity: 0.75,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  image: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },

  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  offerInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  title: {
    ...typography.cardTitle,
    color: colors.text,
  },

  secondaryText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  price: {
    ...typography.price,
    color: colors.offerReservable,
  },

  pastPrice: {
    ...typography.cardTitle,
    color: colors.text,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  pickupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  pickupInfo: {
    flex: 1,
    gap: spacing.xs,
  },

  pickupDate: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
  },

  qrButton: {
    minHeight: 40,
    backgroundColor: colors.offerReservableAction,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },

  qrButtonText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textInverse,
  },

    cardContent: {
    gap: spacing.md,
  },

  offerLink: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  offerLinkText: {
    ...typography.bodySmall,
    fontWeight: '500',
    color: colors.offerReservableAction,
  },
});