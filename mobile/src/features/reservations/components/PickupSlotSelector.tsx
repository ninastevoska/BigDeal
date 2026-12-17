
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerPickupSlot } from '@/data/repositories/publicCatalogRepository';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import {
  formatPickupDate,
  formatPickupInterval,
  getPickupDateKey,
} from '../reservationFormatters';

type Props = {
  slots: BuyerPickupSlot[];
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
  disabled?: boolean;
};

type PickupSlotGroup = {
  date: string;
  slots: BuyerPickupSlot[];
};

function groupPickupSlots(
  slots: BuyerPickupSlot[]
): PickupSlotGroup[] {
  const groups = new Map<string, PickupSlotGroup>();

  const sortedSlots = [...slots].sort(
    (a, b) =>
      new Date(a.startsAt).getTime() -
      new Date(b.startsAt).getTime()
  );

  for (const slot of sortedSlots) {
    const key = getPickupDateKey(slot.startsAt);
    const group = groups.get(key);

    if (group) {
      group.slots.push(slot);
    } else {
      groups.set(key, {
        date: slot.startsAt,
        slots: [slot],
      });
    }
  }

  return Array.from(groups.values());
}

export function PickupSlotSelector({
  slots,
  selectedSlotId,
  onSelectSlot,
  disabled = false,
}: Props) {
  const groups = groupPickupSlots(slots);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Termin prevzema</Text>

      {groups.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Trenutno ni razpoložljivih terminov prevzema.
          </Text>
        </View>
      ) : (
        <View style={styles.groups}>
          {groups.map(group => (
            <View
              key={getPickupDateKey(group.date)}
              style={styles.group}
            >
              <Text style={styles.dateLabel}>
                {formatPickupDate(group.date)}
              </Text>

              {group.slots.map(slot => {
                const selected = slot.id === selectedSlotId;

                return (
                  <Pressable
                    key={slot.id}
                    onPress={() => onSelectSlot(slot.id)}
                    disabled={disabled}
                    accessibilityRole="radio"
                    accessibilityLabel={
                      `${formatPickupDate(slot.startsAt)}, ` +
                      formatPickupInterval(
                        slot.startsAt,
                        slot.endsAt
                      )
                    }
                    accessibilityState={{
                      checked: selected,
                      disabled,
                    }}
                    style={({ pressed }) => [
                      styles.slot,
                      selected && styles.selectedSlot,
                      pressed && !disabled && styles.pressedSlot,
                      disabled && styles.disabledSlot,
                    ]}
                  >
                    <Text
                      style={[
                        styles.slotTime,
                        selected && styles.selectedSlotTime,
                      ]}
                    >
                      {formatPickupInterval(
                        slot.startsAt,
                        slot.endsAt
                      )}
                    </Text>

                    <View
                      style={[
                        styles.radio,
                        selected && styles.selectedRadio,
                      ]}
                    >
                      {selected && (
                        <View style={styles.radioDot} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  title: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  groups: {
    gap: spacing.lg,
  },

  group: {
    gap: spacing.sm,
  },

  dateLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  slot: {
    minHeight: 52,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },

  selectedSlot: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.primary,
  },

  pressedSlot: {
    backgroundColor: colors.surfaceSecondary,
  },

  disabledSlot: {
    opacity: 0.6,
  },

  slotTime: {
    ...typography.body,
    flex: 1,
    color: colors.text,
  },

  selectedSlotTime: {
    color: colors.primary,
    fontWeight: '600',
  },

  radio: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectedRadio: {
    borderColor: colors.primary,
  },

  radioDot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },

  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
