import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerCategory } from '@/data/repositories/publicCatalogRepository';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type Props = {
  category: BuyerCategory;
  onPress: () => void;
};

const icons: Record<string, string> = {
  'Hrana in pijača': '🍽️',
  'Živila': '🛒',
  'Moda in obutev': '👟',
  'Elektronika': '💻',
  'Lepota in nega': '🧴',
  'Šport in prosti čas': '⚽',
  'Dom in vrt': '🏡',
  'Drugo': '🎁',
};

export function CategoryCard({ category, onPress }: Props) {

  return (
    <Pressable style={styles.card} onPress={onPress}>

      <View style={styles.iconBox}>
        <Text style={styles.icon}>
          {icons[category.name] ?? '🏷️'}
        </Text>
      </View>

      <Text style={styles.title}>
        {category.name}
      </Text>

      <Text style={styles.description}>
        Oglej si ponudbe
      </Text>

    </Pressable>
  );
}

const styles = StyleSheet.create({

  card: {
    width: '48%',
    minHeight: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },

  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    fontSize: 24,
  },

  title: {
    ...typography.cardTitle,
    color: colors.text,
  },

  description: {
    ...typography.caption,
    color: colors.textSecondary,
  },

});