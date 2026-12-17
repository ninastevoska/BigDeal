
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import { formatQuantity } from '../reservationFormatters';

type Props = {
  quantity: number;
  availableQuantity: number;
  maxQuantity: number;
  onQuantityChange: (quantity: number) => void;
  disabled?: boolean;
};

export function QuantitySelector({
  quantity,
  availableQuantity,
  maxQuantity,
  onQuantityChange,
  disabled = false,
}: Props) {
  const limit = Math.max(
    0,
    Math.min(availableQuantity, maxQuantity)
  );

  const canDecrease = !disabled && quantity > 1;
  const canIncrease = !disabled && quantity < limit;

  const availabilityText =
    availableQuantity === 0
      ? 'Razprodano'
      : limit === 0
        ? 'Dosežena omejitev'
        : `Še ${formatQuantity(limit)}`;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Izberi količino</Text>

      <View style={styles.card}>
        <View style={styles.stockInfo}>
          <Text style={styles.label}>Na voljo za rezervacijo</Text>

          <Text
            style={[
              styles.stockValue,
              limit === 0 && styles.unavailableText,
            ]}
          >
            {availabilityText}
          </Text>
        </View>

        <View style={styles.controls}>
          <Pressable
            onPress={() => onQuantityChange(quantity - 1)}
            disabled={!canDecrease}
            accessibilityRole="button"
            accessibilityLabel="Zmanjšaj količino"
            accessibilityState={{ disabled: !canDecrease }}
            style={({ pressed }) => [
              styles.button,
              !canDecrease && styles.disabledButton,
              pressed && canDecrease && styles.pressedButton,
            ]}
          >
            <Text
              style={[
                styles.buttonText,
                !canDecrease && styles.disabledText,
              ]}
            >
              −
            </Text>
          </Pressable>

          <Text
            style={styles.quantity}
            accessibilityLiveRegion="polite"
          >
            {limit > 0 ? quantity : 0}
          </Text>

          <Pressable
            onPress={() => onQuantityChange(quantity + 1)}
            disabled={!canIncrease}
            accessibilityRole="button"
            accessibilityLabel="Povečaj količino"
            accessibilityState={{ disabled: !canIncrease }}
            style={({ pressed }) => [
              styles.button,
              !canIncrease && styles.disabledButton,
              pressed && canIncrease && styles.pressedButton,
            ]}
          >
            <Text
              style={[
                styles.buttonText,
                !canIncrease && styles.disabledText,
              ]}
            >
              +
            </Text>
          </Pressable>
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
    padding: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },

  stockInfo: {
    flexGrow: 1,
    flexShrink: 1,
    gap: spacing.xs,
  },

  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  stockValue: {
    ...typography.cardTitle,
    color: colors.primary,
  },

  unavailableText: {
    color: colors.error,
  },

  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.primary,
  },

  pressedButton: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.primary,
  },

  disabledButton: {
    backgroundColor: colors.surfaceSecondary,
  },

  disabledText: {
    color: colors.disabled,
  },

  quantity: {
    ...typography.sectionTitle,
    minWidth: 32,
    textAlign: 'center',
    color: colors.text,
  },
});
