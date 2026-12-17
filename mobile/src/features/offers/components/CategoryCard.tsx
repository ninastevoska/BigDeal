import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { BuyerCategory } from '@/data/repositories/publicCatalogRepository';

import { AppIcon } from '@/shared/components/AppIcon';
import { getCategoryTheme } from '@/theme/categoryTheme';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

type Props = {
  category: BuyerCategory;
  onPress: () => void;
};

export function CategoryCard({ category, onPress }: Props) {
  const theme = getCategoryTheme(category.slug);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={category.name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.background },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <AppIcon
            name={theme.icon}
            size={26}
            color={theme.foreground}
          />
        </View>

        <AppIcon
          name="chevron-right"
          size={18}
          color={theme.foreground}
        />
      </View>

      <Text
        style={[
          styles.title,
          { color: theme.foreground },
        ]}
      >
        {category.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    minHeight: 112,
    borderRadius: radius.lg,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  pressed: {
    opacity: 0.75,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    ...typography.cardTitle,
  },
});