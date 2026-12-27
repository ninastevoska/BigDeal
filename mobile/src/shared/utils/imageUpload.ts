const IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export type SupportedImageType =
  keyof typeof IMAGE_EXTENSIONS;

export type ImageUpload = {
  data: ArrayBuffer;
  mimeType: string;
};

function isSupportedImageType(
  mimeType: string
): mimeType is SupportedImageType {
  return Object.prototype.hasOwnProperty.call(
    IMAGE_EXTENSIONS,
    mimeType
  );
}

export function validateImageUpload(
  image: ImageUpload,
  maxSize: number
): string {
  if (!isSupportedImageType(image.mimeType)) {
    throw new Error('IMAGE_TYPE_NOT_SUPPORTED');
  }

  if (image.data.byteLength === 0) {
    throw new Error('IMAGE_EMPTY');
  }

  if (image.data.byteLength > maxSize) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  return IMAGE_EXTENSIONS[image.mimeType];
}