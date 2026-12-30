import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { MAX_PROFILE_IMAGE_SIZE } from '@/data/repositories/profileImageRepository';
import { profileImageService } from '@/services/profileImageService';
import { FormMessage } from '@/shared/components/FormMessage';
import { readImageFile } from '@/shared/utils/imageFile';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  avatarUrl: string | null;
  initials: string;
  onChanged: () => void;
};

function getImageError(error: unknown): string {
  const code = error instanceof Error ? error.message : '';

  switch (code) {
    case 'IMAGE_TYPE_NOT_SUPPORTED':
      return 'Izberi fotografijo v formatu JPG, PNG ali WebP.';
    case 'IMAGE_TOO_LARGE':
      return 'Fotografija je prevelika. Največja velikost je 2 MB.';
    case 'IMAGE_EMPTY':
      return 'Izbrana fotografija je prazna.';
    default:
      return 'Fotografije ni bilo mogoče shraniti. Poskusi znova.';
  }
}

// Profilna fotografija: izbira iz galerije ali kamere in odstranitev.
// Shranjevanje opravi profileImageService (Storage + profiles.avatar_path).
export function ProfileAvatarPicker({ avatarUrl, initials, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choose(source: 'library' | 'camera') {
    if (busy) return;

    setError('');

    try {
      let result: ImagePicker.ImagePickerResult;

      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          setError('Za fotografiranje dovoli dostop do kamere.');
          return;
        }

        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });
      }

      if (result.canceled || !result.assets[0]) return;

      setBusy(true);

      const image = await readImageFile(result.assets[0], MAX_PROFILE_IMAGE_SIZE);

      await profileImageService.saveAvatar(image);
      onChanged();
    } catch (pickError) {
      setError(getImageError(pickError));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;

    setBusy(true);
    setError('');

    try {
      await profileImageService.saveAvatar(null);
      onChanged();
    } catch {
      setError('Fotografije ni bilo mogoče odstraniti. Poskusi znova.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={styles.image}
            accessibilityLabel="Profilna fotografija"
          />
        ) : (
          <Text style={styles.initials} accessibilityLabel="Ni profilne fotografije">
            {initials}
          </Text>
        )}

        {busy ? (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.textInverse} />
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => choose('library')}
          disabled={busy}
          accessibilityRole="button"
          style={styles.action}
        >
          <Text style={styles.actionText}>{avatarUrl ? 'Zamenjaj fotografijo' : 'Dodaj fotografijo'}</Text>
        </Pressable>

        {Platform.OS !== 'web' ? (
          <Pressable
            onPress={() => choose('camera')}
            disabled={busy}
            accessibilityRole="button"
            style={styles.action}
          >
            <Text style={styles.actionText}>Fotografiraj</Text>
          </Pressable>
        ) : null}

        {avatarUrl ? (
          <Pressable onPress={remove} disabled={busy} accessibilityRole="button" style={styles.action}>
            <Text style={[styles.actionText, styles.removeText]}>Odstrani</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <FormMessage type="error" message={error} /> : null}
    </View>
  );
}

const AVATAR_SIZE = 104;

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  initials: { fontSize: 36, fontWeight: '700', color: colors.primary },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(38, 45, 37, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  action: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  actionText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  removeText: { color: colors.error },
});
