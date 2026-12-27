import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/shared/components/AppIcon';
import { ImageGallery } from '@/shared/components/ImageGallery';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';

type Props = {
  title: string;
  imageUrls: (string | null)[];
  saved: boolean;
  onBack: () => void;
  onShare: () => void;
  onToggleSaved: () => void;
};

export function OfferDetailsHeader({
  title,
  imageUrls,
  saved,
  onBack,
  onShare,
  onToggleSaved,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Pressable
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Nazaj"
          onPress={onBack}
        >
          <AppIcon name="arrow-left" color={colors.primary} />
        </Pressable>

        <View style={styles.actions}>
          <Pressable
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Deli ponudbo"
            onPress={onShare}
          >
            <AppIcon name="share" size={22} color={colors.primary} />
          </Pressable>

          <Pressable
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Shrani ponudbo"
            accessibilityState={{ selected: saved }}
            onPress={onToggleSaved}
          >
            <AppIcon
              name="heart"
              size={23}
              color={colors.primary}
              fill={saved ? colors.primary : 'none'}
            />
          </Pressable>
        </View>
      </View>

      <ImageGallery
        imageUrls={imageUrls}
        title={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },

  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});