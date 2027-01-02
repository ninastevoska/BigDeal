import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import PromotionOfferForm from './PromotionOfferForm';
import ReservableOfferForm from './ReservableOfferForm';

type OfferType = 'RESERVABLE' | 'PROMOTION';

type Props = {
  businessName: string;
  businessId: string;
  onBack: () => void;
};

export default function PublishOfferScreen({ businessName, businessId, onBack }: Props) {
  const [selectedType, setSelectedType] = useState<OfferType | null>(null);
  const [publishing, setPublishing] = useState(false);

  function goBack() {
    if (publishing) return;
    if (selectedType) {
      setSelectedType(null);
    } else {
      onBack();
    }
  }

  function renderOption(
    type: OfferType,
    title: string,
    description: string,
    icon: AppIconName,
  ) {
    return (
      <Pressable
        key={type}
        onPress={() => setSelectedType(type)}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={({ pressed }) => [
          styles.option,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.optionIcon}>
          <AppIcon name={icon} size={26} color={colors.primary} />
        </View>
        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
        <AppIcon name="chevron-right" size={20} color={colors.textSecondary} />
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel={selectedType ? 'Nazaj na izbiro' : 'Nazaj na ponudnika'}
          onPress={goBack}
          disabled={publishing}
        />
        <View style={styles.headerText}>
          <Text style={styles.title}>Objavi ponudbo</Text>
          <Text style={styles.description}>{businessName}</Text>
        </View>
      </View>

      {selectedType === null ? (
        <>
          <Text style={styles.intro}>Katero vrsto ponudbe želiš objaviti?</Text>
          {renderOption(
            'RESERVABLE',
            'Rezervacijska ponudba',
            'Kupec ponudbo rezervira in prevzame ob izbranem terminu.',
            'shopping-basket',
          )}
          {renderOption(
            'PROMOTION',
            'Akcija',
            'Kupec ugodnost izkoristi v trgovini brez rezervacije.',
            'tag',
          )}
        </>
      ) : selectedType === 'PROMOTION' ? (
        <View style={styles.formContainer}>
          <PromotionOfferForm businessId={businessId} onPublishingChange={setPublishing} />
          <PrimaryButton title="Spremeni vrsto ponudbe" fullWidth disabled={publishing} onPress={() => setSelectedType(null)} />
        </View>
      ) : (
        <View style={styles.formContainer}>
          <ReservableOfferForm businessId={businessId} onPublishingChange={setPublishing} />
          <PrimaryButton title="Spremeni vrsto ponudbe" fullWidth disabled={publishing} onPress={() => setSelectedType(null)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.screenTitle,
    color: colors.primary,
  },
  intro: {
    ...typography.body,
    color: colors.text,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    minHeight: 100,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  pressed: {
    opacity: 0.75,
  },
  optionIcon: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  optionText: {
    flex: 1,
    gap: spacing.xs,
  },
  optionTitle: {
    ...typography.cardTitle,
    color: colors.primary,
  },
  formContainer: { gap: spacing.lg },
});
