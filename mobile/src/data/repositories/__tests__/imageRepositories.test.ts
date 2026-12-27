import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { supabase } from '@/data/supabase/client';
import {
  createQueryBuilder,
  type SupabaseMock,
} from '@/test-utils/supabaseMock';

import { validateImageUpload } from
  '@/shared/utils/imageUpload';

import { offerImageRepository } from
  '../offerImageRepository';

import { profileImageRepository } from
  '../profileImageRepository';

import { offerImageService } from
  '@/services/offerImageService';

import { profileImageService } from
  '@/services/profileImageService';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    from: jest.fn(),
    rpc: jest.fn(),
    storage: { from: jest.fn() },
    auth: { getUser: jest.fn() },
  },
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'test-image',
}));

const mockSupabase = supabase as unknown as SupabaseMock;

const image = {
  data: new ArrayBuffer(100),
  mimeType: 'image/jpeg',
};

const oldPath = 'business-1/offer-1/old.jpg';
const newPath = 'business-1/offer-1/new.jpg';

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});


// 1. Validacija fotografij

describe('Validacija fotografij', () => {
  it('sprejme JPEG fotografijo', () => {
    expect(
      validateImageUpload(image, 1024)
    ).toBe('jpg');
  });

  it('zavrne nepodprti format', () => {
    expect(() =>
      validateImageUpload(
        { ...image, mimeType: 'image/gif' },
        1024
      )
    ).toThrow('IMAGE_TYPE_NOT_SUPPORTED');
  });

  it('zavrne prazno datoteko', () => {
    expect(() =>
      validateImageUpload(
        { ...image, data: new ArrayBuffer(0) },
        1024
      )
    ).toThrow('IMAGE_EMPTY');
  });

  it('zavrne preveliko fotografijo', () => {
    expect(() =>
      validateImageUpload(image, 50)
    ).toThrow('IMAGE_TOO_LARGE');
  });
});


// 2. Fotografije ponudb

describe('offerImageRepository', () => {
  it('pravilno razvrsti fotografije', async () => {
    mockSupabase.from.mockReturnValue(
      createQueryBuilder({
        data: {
          image_path: 'a.jpg',
          offer_images: [
            { image_path: 'c.jpg', sort_order: 3 },
            { image_path: 'b.jpg', sort_order: 2 },
          ],
        },
        error: null,
      })
    );

    const result =
      await offerImageRepository.getImagePaths('offer-1');

    expect(result).toEqual([
      'a.jpg',
      'b.jpg',
      'c.jpg',
    ]);
  });

  it('naloži fotografijo na pravilno pot', async () => {
    const upload = jest
      .fn<(...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue({ error: null });

    mockSupabase.storage.from.mockReturnValue({
      upload,
    });

    const path = await offerImageRepository.uploadImage(
      'business-1',
      'offer-1',
      image
    );

    expect(path).toBe(
      'business-1/offer-1/test-image.jpg'
    );

    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('shrani seznam fotografij prek RPC', async () => {
    mockSupabase.rpc.mockResolvedValue({ error: null });

    await offerImageRepository.setImages(
      'offer-1',
      ['a.jpg', 'b.jpg']
    );

    expect(mockSupabase.rpc).toHaveBeenCalledWith(
      'set_offer_images',
      {
        p_offer_id: 'offer-1',
        p_image_paths: ['a.jpg', 'b.jpg'],
      }
    );
  });

  it('zavrne več kot pet fotografij', async () => {
    await expect(
      offerImageRepository.setImages(
        'offer-1',
        ['a', 'b', 'c', 'd', 'e', 'f']
      )
    ).rejects.toThrow('TOO_MANY_IMAGES');
  });
});


// 3. Shranjevanje galerije

describe('offerImageService', () => {
  it('po shranjevanju odstrani staro fotografijo', async () => {
    jest.spyOn(offerImageRepository, 'getImagePaths')
      .mockResolvedValueOnce([oldPath])
      .mockResolvedValueOnce([newPath]);

    jest.spyOn(offerImageRepository, 'uploadImage')
      .mockResolvedValue(newPath);

    jest.spyOn(offerImageRepository, 'setImages')
      .mockResolvedValue(undefined);

    const remove = jest
      .spyOn(offerImageRepository, 'removeImages')
      .mockResolvedValue(undefined);

    await offerImageService.saveGallery(
      'business-1',
      'offer-1',
      [{ type: 'new', image }]
    );

    expect(remove).toHaveBeenCalledWith([oldPath]);
  });

  it('ob napaki odstrani nepovezano novo fotografijo', async () => {
    jest.spyOn(offerImageRepository, 'getImagePaths')
      .mockResolvedValue([oldPath]);

    jest.spyOn(offerImageRepository, 'uploadImage')
      .mockResolvedValue(newPath);

    jest.spyOn(offerImageRepository, 'setImages')
      .mockRejectedValue(new Error('SAVE_FAILED'));

    const remove = jest
      .spyOn(offerImageRepository, 'removeImages')
      .mockResolvedValue(undefined);

    await expect(
      offerImageService.saveGallery(
        'business-1',
        'offer-1',
        [{ type: 'new', image }]
      )
    ).rejects.toThrow('SAVE_FAILED');

    expect(remove).toHaveBeenCalledWith([newPath]);
  });
});


// 4. Profilne fotografije

describe('Profilne fotografije', () => {
  it('dovoli profil brez fotografije', async () => {
    await expect(
      profileImageRepository.getAvatarUrl(null)
    ).resolves.toBeNull();
  });

  it('omogoča odstranitev profilne fotografije', async () => {
    const path = 'user-1/avatar.jpg';

    jest.spyOn(profileImageRepository, 'getCurrentUserId')
      .mockResolvedValue('user-1');

    jest.spyOn(profileImageRepository, 'getAvatarPath')
      .mockResolvedValueOnce(path)
      .mockResolvedValueOnce(null);

    const setPath = jest
      .spyOn(profileImageRepository, 'setAvatarPath')
      .mockResolvedValue(undefined);

    const remove = jest
      .spyOn(profileImageRepository, 'removeAvatar')
      .mockResolvedValue(undefined);

    await profileImageService.saveAvatar(null);

    expect(setPath).toHaveBeenCalledWith('user-1', null);
    expect(remove).toHaveBeenCalledWith(path);
  });
});