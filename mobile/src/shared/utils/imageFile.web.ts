import type { ImagePickerAsset } from 'expo-image-picker';

import { validateImageUpload } from './imageUpload';

import type { ImageUpload } from './imageUpload';

export async function readImageFile(
  asset: ImagePickerAsset,
  maxSize: number
): Promise<ImageUpload> {
  if (asset.fileSize && asset.fileSize > maxSize) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  let file: Blob;

  if (asset.file) {
    file = asset.file;
  } else {
    const response = await fetch(asset.uri);

    if (!response.ok) {
      throw new Error('IMAGE_READ_FAILED');
    }

    file = await response.blob();
  }

  if (file.size > maxSize) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  const image: ImageUpload = {
    data: await file.arrayBuffer(),
    mimeType: file.type || asset.mimeType || '',
  };

  validateImageUpload(image, maxSize);

  return image;
}