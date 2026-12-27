import {
  MAX_OFFER_IMAGES,
  offerImageRepository,
} from '@/data/repositories/offerImageRepository';

import type {
  ImageUpload,
} from '@/data/repositories/offerImageRepository';

export type GallerySelection =
  | {
      type: 'existing';
      path: string;
    }
  | {
      type: 'new';
      image: ImageUpload;
    };

export type GallerySaveResult = {
  cleanupPending: boolean;
};

// Odstranimo samo fotografije, ki ne pripadajo
// več trenutni galeriji ponudbe.
async function removeUnusedImages(
  businessId: string,
  offerId: string,
  paths: string[]
): Promise<boolean> {
  const prefix = `${businessId}/${offerId}/`;

  const ownedPaths = [...new Set(paths)].filter(
    path => path.startsWith(prefix)
  );

  if (ownedPaths.length === 0) {
    return true;
  }

  try {
    const currentPaths =
      await offerImageRepository.getImagePaths(offerId);

    if (currentPaths === null) {
      return false;
    }

    const usedPaths = new Set(currentPaths);

    const unusedPaths = ownedPaths.filter(
      path => !usedPaths.has(path)
    );

    await offerImageRepository.removeImages(unusedPaths);

    return true;
  } catch {
    return false;
  }
}

export const offerImageService = {
  // Shrani celotno galerijo v vrstnem redu,
  // ki ga je določil uporabnik.
  async saveGallery(
    businessId: string,
    offerId: string,
    selection: GallerySelection[]
  ): Promise<GallerySaveResult> {
    if (selection.length > MAX_OFFER_IMAGES) {
      throw new Error('TOO_MANY_IMAGES');
    }

    const previousPaths =
      await offerImageRepository.getImagePaths(offerId);

    if (previousPaths === null) {
      throw new Error('OFFER_NOT_FOUND');
    }

    const uploadedPaths: string[] = [];
    const finalPaths: string[] = [];

    try {
      for (const item of selection) {
        if (item.type === 'existing') {
          if (!previousPaths.includes(item.path)) {
            throw new Error('INVALID_EXISTING_IMAGE');
          }

          finalPaths.push(item.path);
        } else {
          const path =
            await offerImageRepository.uploadImage(
              businessId,
              offerId,
              item.image
            );

          uploadedPaths.push(path);
          finalPaths.push(path);
        }
      }

      // Shranimo končni seznam fotografij v bazo.
      await offerImageRepository.setImages(
        offerId,
        finalPaths
      );
    } catch (error) {
      // Ob napaki poskusimo odstraniti nove fotografije,
      // ki niso povezane s ponudbo.
      await removeUnusedImages(
        businessId,
        offerId,
        uploadedPaths
      );

      throw error;
    }

    // Poiščemo fotografije, ki jih uporabnik
    // ni več vključil v galerijo.
    const removedPaths = previousPaths.filter(
      path => !finalPaths.includes(path)
    );

    const cleanupSuccessful = await removeUnusedImages(
      businessId,
      offerId,
      removedPaths
    );

    return {
      cleanupPending: !cleanupSuccessful,
    };
  },
};