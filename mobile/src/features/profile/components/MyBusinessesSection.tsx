import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { providerRepository, type ProviderBusiness } from '@/data/repositories/providerRepository';
import { getRoleLabel, getVerificationLabel } from '@/features/provider/providerLabels';
import { AppIcon } from '@/shared/components/AppIcon';
import { FormMessage } from '@/shared/components/FormMessage';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  onOpenBusiness: (businessId: string) => void;
  onAddBusiness: () => void;
};

// »Moja podjetja« v profilu: podjetja, v katerih je uporabnik lastnik
// ali zaposleni. Klik odpre ponudnikov del za izbrano podjetje.
export function MyBusinessesSection({ onOpenBusiness, onAddBusiness }: Props) {
  const [businesses, setBusinesses] = useState<ProviderBusiness[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    let active = true;

    providerRepository
      .getMyBusinesses()
      .then((items) => {
        if (!active) return;

        setBusinesses(items);
        setError(false);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(load);

  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Moja podjetja
      </Text>

      {error ? <FormMessage type="error" message="Podjetij ni bilo mogoče naložiti." /> : null}

      {businesses && businesses.length > 0 ? (
        <View style={styles.card}>
          {businesses.map((business, index) => {
            const status =
              business.verificationStatus === 'VERIFIED'
                ? getRoleLabel(business.role)
                : `${getRoleLabel(business.role)} · ${getVerificationLabel(business.verificationStatus)}`;

            return (
              <Pressable
                key={business.id}
                onPress={() => onOpenBusiness(business.id)}
                accessibilityRole="button"
                accessibilityLabel={`${business.name}, ${status}`}
                accessibilityHint="Odpre ponudnikov del za to podjetje"
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.icon}>
                  <AppIcon name="store" size={20} color={colors.primary} />
                </View>
                <View style={styles.text}>
                  <Text style={styles.name}>{business.name}</Text>
                  <Text style={styles.role}>{status}</Text>
                </View>
                <AppIcon name="chevron-right" size={20} color={colors.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {businesses && businesses.length === 0 ? (
        <Text style={styles.empty}>
          Imaš trgovino ali lokal? Registriraj podjetje in objavljaj ponudbe v BigDeal.
        </Text>
      ) : null}

      <Pressable
        onPress={onAddBusiness}
        accessibilityRole="button"
        style={({ pressed }) => [styles.addButton, pressed && styles.pressedText]}
      >
        <AppIcon name="plus" size={18} color={colors.primary} />
        <Text style={styles.addText}>Dodaj podjetje</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  title: { ...typography.cardTitle, fontSize: 18, color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.surfaceSecondary },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  name: { ...typography.body, color: colors.text, fontWeight: '600' },
  role: { ...typography.caption, color: colors.textSecondary },
  empty: { ...typography.bodySmall, color: colors.textSecondary },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  pressedText: { opacity: 0.6 },
  addText: { ...typography.bodySmall, color: colors.primary, fontWeight: '700' },
});
