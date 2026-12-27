import { File } from 'expo-file-system';

import type { ImagePickerAsset } from 'expo-image-picker';

import { validateImageUpload } from './imageUpload';

import type { ImageUpload } from './imageUpload';

export async function readImageFile(
  asset: ImagePickerAsset,
  maxSize: number
): Promise<ImageUpload> {
  const file = new File(asset.uri);

  if (file.size > maxSize) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  const image: ImageUpload = {
    data: await file.arrayBuffer(),
    mimeType: asset.mimeType || file.type,
  };

  validateImageUpload(image, maxSize);

  return image;
}