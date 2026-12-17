
import { StyleSheet, Text, View } from 'react-native';

import type { BuyerPickupSlot } from '@/data/repositories/publicCatalogRepository';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import {
  formatPrice,
  formatQuantity,
  formatPickupDateTime,
} from '../reservationFormatters';

type Props = {
  quantity: number;
  originalPrice: number;
  discountedPrice: number;
  currency: string;
  selectedSlot: BuyerPickupSlot | null;
};

export function ReservationSummary({
  quantity,
  originalPrice,
  discountedPrice,
  currency,
  selectedSlot,
}: Props) {
  const originalTotal = originalPrice * quantity;
  const discountedTotal = discountedPrice * quantity;
  const savings = Math.max(0, originalTotal - discountedTotal);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Povzetek rezervacije</Text>

      <View style={styles.card}>
        <View style={styles.summaryRow}>
          <Text style={styles.label}>Količina</Text>

          <Text style={styles.value}>
            {formatQuantity(quantity)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.label}>Termin</Text>

          <Text
            style={[
              styles.value,
              !selectedSlot && styles.placeholder,
            ]}
          >
            {selectedSlot
              ? formatPickupDateTime(
                  selectedSlot.startsAt,
                  selectedSlot.endsAt
                )
              : 'Ni izbran'}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.summaryRow}>
          <Text style={styles.label}>Redna cena</Text>

          <Text style={styles.originalPrice}>
            {formatPrice(originalTotal, currency)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.label}>Tvoj prihranek</Text>

          <Text style={styles.savings}>
            {formatPrice(savings, currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },

  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flexShrink: 0,
  },

  value: {
    ...typography.bodySmall,
    fontWeight: '500',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
  },

  placeholder: {
    color: colors.textSecondary,
    fontWeight: '400',
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  originalPrice: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
    textAlign: 'right',
  },

  savings: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.success,
    textAlign: 'right',
  },
});
