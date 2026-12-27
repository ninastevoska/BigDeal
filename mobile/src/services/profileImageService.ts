import { profileImageRepository } from
  '@/data/repositories/profileImageRepository';

import type { ImageUpload } from
  '@/shared/utils/imageUpload';

// Odstranimo samo fotografijo, ki je profil
// ne uporablja več.
async function removeUnusedAvatar(
  userId: string,
  path: string
): Promise<boolean> {
  if (!path.startsWith(`${userId}/`)) {
    return false;
  }

  try {
    const currentPath =
      await profileImageRepository.getAvatarPath(userId);

    if (currentPath === path) {
      return false;
    }

    await profileImageRepository.removeAvatar(path);

    return true;
  } catch {
    return false;
  }
}

export const profileImageService = {
  async getAvatar(): Promise<string | null> {
    const userId =
      await profileImageRepository.getCurrentUserId();

    const path =
      await profileImageRepository.getAvatarPath(userId);

    return profileImageRepository.getAvatarUrl(path);
  },

  // Nova fotografija pomeni dodajanje ali zamenjavo.
  // Vrednost null pomeni odstranitev fotografije.
  async saveAvatar(
    image: ImageUpload | null
  ): Promise<{ cleanupPending: boolean }> {
    const userId =
      await profileImageRepository.getCurrentUserId();

    const previousPath =
      await profileImageRepository.getAvatarPath(userId);

    let newPath: string | null = null;

    try {
      if (image) {
        newPath =
          await profileImageRepository.uploadAvatar(
            userId,
            image
          );
      }

      await profileImageRepository.setAvatarPath(
        userId,
        newPath
      );
    } catch (error) {
      if (newPath) {
        await removeUnusedAvatar(userId, newPath);
      }

      throw error;
    }

    if (previousPath && previousPath !== newPath) {
      const removed = await removeUnusedAvatar(
        userId,
        previousPath
      );

      return {
        cleanupPending: !removed,
      };
    }

    return {
      cleanupPending: false,
    };
  },
};