import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  title: string;
  terms: string | null;
};

export function OfferTerms({ title, terms }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!terms?.trim()) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(value => !value)}
        style={styles.header}
      >
        <Text style={styles.title}>{title}</Text>

        <AppIcon
          name="chevron-down"
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>

      {expanded && (
        <Text style={styles.terms}>{terms}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
  },

  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  title: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
    flex: 1,
  },

  terms: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    paddingBottom: spacing.sm,
  },
});