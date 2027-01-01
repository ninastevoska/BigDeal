import { StyleSheet, Text, View } from 'react-native';

import type {
  BuyerReservationStatus,
} from '@/data/repositories/buyerReservationRepository';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  status: BuyerReservationStatus;
};

const statusAppearance: Record<
  BuyerReservationStatus,
  {
    label: string;
    color: string;
    backgroundColor: string;
  }
> = {
  CONFIRMED: {
    label: 'Čaka na prevzem',
    color: colors.offerReservable,
    backgroundColor: colors.offerReservableSoft,
  },

  COMPLETED: {
    label: 'Prevzeta',
    color: colors.success,
    backgroundColor: colors.offerReservableSoft,
  },

  CANCELLED: {
    label: 'Preklicana',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceSecondary,
  },

  CANCELLED_BY_PROVIDER: {
    label: 'Preklical ponudnik',
    color: colors.error,
    backgroundColor: colors.offerPromotionSoft,
  },

  EXPIRED: {
    label: 'Potekla',
    color: colors.warning,
    backgroundColor: colors.offerPromotionSoft,
  },
};

export function ReservationStatusBadge({ status }: Props) {
  const appearance = statusAppearance[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: appearance.backgroundColor },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: appearance.color },
        ]}
      >
        {appearance.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },

  label: {
    ...typography.caption,
    fontWeight: '600',
  },
});