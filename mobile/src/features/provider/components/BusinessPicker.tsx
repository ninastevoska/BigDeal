import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ProviderBusiness } from '@/data/repositories/providerRepository';
import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { getRoleLabel, getVerificationLabel } from '../providerLabels';

type Props = {
  businesses: ProviderBusiness[];
  onSelect: (businessId: string) => void;
  onOpenBuyer: () => void;
  // Gumb za ustvarjanje novega podjetja pod seznamom.
  onCreateBusiness?: () => void;
};

export function BusinessPicker({ businesses, onSelect, onOpenBuyer, onCreateBusiness }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Izberi podjetje</Text>
      <Text style={styles.description}>
        {businesses.length > 1
          ? 'Sodeluješ v več podjetjih. Izberi, v katerem želiš delati.'
          : 'Izberi podjetje, v katerem želiš delati. Izbiro si zapomnimo, spremeniš jo z »Zamenjaj podjetje«.'}
      </Text>

      <View style={styles.list}>
        {businesses.map((business) => (
          <Pressable
            key={business.id}
            onPress={() => onSelect(business.id)}
            accessibilityRole="button"
            accessibilityLabel={business.name}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.icon}>
              <AppIcon name="store" size={26} color={colors.primary} />
            </View>

            <View style={styles.info}>
              <Text style={styles.name}>{business.name}</Text>
              {business.locationName ? (
                <Text style={styles.meta}>{business.locationName}</Text>
              ) : null}
              <Text style={styles.meta}>
                {getRoleLabel(business.role)} · {getVerificationLabel(business.verificationStatus)}
              </Text>
            </View>

            <AppIcon name="chevron-right" size={22} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>

      {onCreateBusiness ? (
        <Pressable
          onPress={onCreateBusiness}
          accessibilityRole="button"
          style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}
        >
          <AppIcon name="plus" size={20} color={colors.primary} />
          <Text style={styles.createText}>Ustvari novo podjetje</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={onOpenBuyer} style={styles.linkButton} accessibilityRole="link">
        <Text style={styles.link}>‹ Nazaj na odkrivanje ugodnosti</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  createText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '700',
  },
  title: {
    ...typography.screenTitle,
    color: colors.text,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  list: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  pressed: {
    opacity: 0.75,
  },
  icon: {
    width: 44, height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    ...typography.cardTitle,
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  linkButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  link: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
});