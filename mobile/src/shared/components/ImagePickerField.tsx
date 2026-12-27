import { useState } from 'react';

import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';

import { AppIcon } from '@/shared/components/AppIcon';
import { IconButton } from '@/shared/components/IconButton';
import { readImageFile } from '@/shared/utils/imageFile';

import type { ImageUpload } from '@/shared/utils/imageUpload';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export type SelectedImage =
  | {
      type: 'existing';
      path: string;
      previewUri: string | null;
    }
  | {
      type: 'new';
      image: ImageUpload;
      previewUri: string;
    };

type Props = {
  value: SelectedImage[];
  onChange: (images: SelectedImage[]) => void;
  maxImages: number;
  maxSize: number;
  title?: string;
  disabled?: boolean;
};

type ImageSource = 'library' | 'camera';


// Tehnična sporočila pretvorimo v razumljiva obvestila.
function getErrorMessage(error: unknown): string {
  const code =
    error instanceof Error ? error.message : '';

  switch (code) {
    case 'IMAGE_TYPE_NOT_SUPPORTED':
      return 'Izberi fotografijo v formatu JPG, PNG ali WebP.';

    case 'IMAGE_TOO_LARGE':
      return 'Izbrana fotografija je prevelika.';

    case 'IMAGE_EMPTY':
      return 'Izbrana fotografija je prazna.';

    default:
      return 'Fotografije ni bilo mogoče prebrati. Poskusi znova.';
  }
}


export function ImagePickerField({
  value,
  onChange,
  maxImages,
  maxSize,
  title = 'Fotografije',
  disabled = false,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remaining = maxImages - value.length;
  const canAdd = remaining > 0 && !disabled && !busy;

  async function pickImages(source: ImageSource) {
    if (!canAdd) return;

    setError('');
    setBusy(true);

    try {
      let result: ImagePicker.ImagePickerResult;

      if (source === 'camera') {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          setError('Za fotografiranje dovoli dostop do kamere.');
          return;
        }

        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 1,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: remaining > 1,
          selectionLimit: remaining,
          quality: 1,
        });
      }

      if (result.canceled) return;

      if (result.assets.length > remaining) {
        setError(`Dodaš lahko še največ ${remaining} fotografij.`);
        return;
      }

      const selected: SelectedImage[] = [];

      for (const asset of result.assets) {
        const image = await readImageFile(asset, maxSize);

        selected.push({
          type: 'new',
          image,
          previewUri: asset.uri,
        });
      }

      onChange([...value, ...selected]);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function removeImage(index: number) {
    if (disabled || busy) return;

    onChange(
      value.filter((_, position) => position !== index)
    );

    setError('');
  }

  function makeCoverImage(index: number) {
    if (disabled || busy || index === 0) return;

    const selected = value[index];

    onChange([
      selected,
      ...value.filter((_, position) => position !== index),
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>{title}</Text>

        <Text style={styles.counter}>
          {value.length}/{maxImages}
        </Text>
      </View>

      <View style={styles.grid}>
        {value.map((item, index) => (
          <View
            key={`${item.previewUri}-${index}`}
            style={styles.item}
          >
            <View style={styles.preview}>
              {item.previewUri ? (
                <Image
                  source={{ uri: item.previewUri }}
                  style={styles.image}
                  resizeMode="cover"
                  accessibilityLabel={
                    `Fotografija ${index + 1}`
                  }
                />
              ) : (
                <AppIcon
                  name="image-off"
                  color={colors.textSecondary}
                />
              )}

              <IconButton
                icon="x"
                accessibilityLabel={
                  `Odstrani fotografijo ${index + 1}`
                }
                onPress={() => removeImage(index)}
                disabled={disabled || busy}
                iconSize={16}
                style={styles.removeButton}
              />
            </View>

            {maxImages > 1 && (
              index === 0 ? (
                <View style={styles.coverBadge}>
                  <Text style={styles.coverText}>
                    Naslovna
                  </Text>
                </View>
              ) : (
                <Pressable
                  onPress={() => makeCoverImage(index)}
                  disabled={disabled || busy}
                  accessibilityRole="button"
                >
                  <Text style={styles.coverAction}>
                    Nastavi kot naslovno
                  </Text>
                </Pressable>
              )
            )}
          </View>
        ))}
      </View>

      {remaining > 0 && (
        <View style={styles.actions}>
          <Pressable
            style={[
              styles.button,
              !canAdd && styles.disabled,
            ]}
            disabled={!canAdd}
            accessibilityRole="button"
            onPress={() => pickImages('library')}
          >
            <AppIcon
              name="plus"
              size={20}
              color={colors.primary}
            />

            <Text style={styles.buttonText}>
              Izberi fotografije
            </Text>
          </Pressable>

          {Platform.OS !== 'web' && (
            <Pressable
              style={[
                styles.button,
                !canAdd && styles.disabled,
              ]}
              disabled={!canAdd}
              accessibilityRole="button"
              onPress={() => pickImages('camera')}
            >
              <Text style={styles.buttonText}>
                Posnemi fotografijo
              </Text>
            </Pressable>
          )}
        </View>
      )}

      <Text style={styles.hint}>
        JPG, PNG ali WebP · največ{' '}
        {maxSize / (1024 * 1024)} MB na fotografijo
      </Text>

      {busy && (
        <Text style={styles.hint}>
          Pripravljam fotografije...
        </Text>
      )}

      {error !== '' && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  heading: {
    ...typography.sectionTitle,
    color: colors.text,
  },

  counter: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  item: {
    width: 108,
    gap: spacing.xs,
  },

  preview: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  removeButton: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: 44,
    height: 44,
    borderRadius: radius.full,
  },

  coverBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },

  coverText: {
    ...typography.caption,
    color: colors.primary,
  },

  coverAction: {
    ...typography.caption,
    color: colors.primary,
    paddingVertical: spacing.xs,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },

  buttonText: {
    ...typography.bodySmall,
    color: colors.primary,
  },

  disabled: {
    opacity: 0.5,
  },

  hint: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  error: {
    ...typography.bodySmall,
    color: colors.error,
  },
});