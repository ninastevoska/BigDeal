import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type Props = {
  address: string;
  onDirections?: () => void;
};

export function OfferDetailsLocation({
  address,
  onDirections,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.addressRow}>
        <AppIcon
          name="map-pin"
          size={22}
          color={colors.primary}
        />

        <Text style={styles.address}>
          {address || 'Naslov ni na voljo'}
        </Text>
      </View>

      {address && onDirections && (
        <Pressable
          accessibilityRole="button"
          onPress={onDirections}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon
            name="navigation"
            size={18}
            color={colors.offerReservableAction}
          />

          <Text style={styles.buttonText}>
            Kako do tja?
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },

  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  address: {
    ...typography.bodySmall,
    color: colors.text,
    flex: 1,
  },

  button: {
    minHeight: 40,
    borderWidth: 1,
    borderColor: colors.offerReservableAction,
    borderRadius: radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
  },

  buttonText: {
    ...typography.bodySmall,
    fontWeight: '500',
    color: colors.offerReservableAction,
  },

  pressed: {
    opacity: 0.7,
  },
});