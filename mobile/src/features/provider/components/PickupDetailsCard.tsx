import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {
  PickupReservation,
} from '@/data/repositories/providerPickupRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import type { AppIconName } from '@/shared/components/AppIcon';

import {
  formatPrice,
  formatQuantity,
  formatPickupDateTime,
} from '@/features/reservations/reservationFormatters';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  reservation: PickupReservation;
};

// Enotna vrstica podatkov o rezervaciji.
function DetailRow({
  icon,
  label,
  value,
}: {
  icon: AppIconName;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.iconContainer}>
        <AppIcon
          name={icon}
          size={20}
          color={colors.primary}
        />
      </View>

      <View style={styles.detailContent}>
        <Text style={styles.label}>
          {label}
        </Text>

        <Text style={styles.value}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function PickupDetailsCard({
  reservation,
}: Props) {
  const customerName = [
    reservation.customerFirstName,
    reservation.customerLastName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Text style={styles.offerTitle}>
          {reservation.offerTitle}
        </Text>

        <Text style={styles.reservationCode}>
          {reservation.reservationCode}
        </Text>
      </View>

      <View style={styles.divider} />

      <DetailRow
        icon="user-round"
        label="Kupec"
        value={customerName || 'Ime ni na voljo'}
      />

      <DetailRow
        icon="package"
        label="Količina"
        value={formatQuantity(reservation.quantity)}
      />

      <DetailRow
        icon="calendar-days"
        label="Termin prevzema"
        value={formatPickupDateTime(
          reservation.pickupStartsAt,
          reservation.pickupEndsAt
        )}
      />

      <View style={styles.divider} />

      <View style={styles.priceRow}>
        <View style={styles.detailContent}>
          <Text style={styles.paymentTitle}>
            {reservation.canConfirm
              ? 'Skupaj za plačilo'
              : 'Skupni znesek'}
          </Text>

          {reservation.canConfirm && (
            <Text style={styles.label}>
              Plačilo ob osebnem prevzemu
            </Text>
          )}
        </View>

        <Text style={styles.price}>
          {formatPrice(reservation.totalPrice)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.lg,
  },

  heading: {
    gap: spacing.xs,
  },

  offerTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  reservationCode: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    letterSpacing: 0.8,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailContent: {
    flex: 1,
    gap: spacing.xs,
  },

  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  value: {
    ...typography.body,
    color: colors.text,
    fontWeight: '500',
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },

  paymentTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },

  price: {
    ...typography.price,
    color: colors.offerReservable,
  },
});