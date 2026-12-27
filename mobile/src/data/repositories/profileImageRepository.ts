import * as Crypto from 'expo-crypto';

import { supabase } from '@/data/supabase/client';
import { validateImageUpload } from '@/shared/utils/imageUpload';

import type { ImageUpload } from '@/shared/utils/imageUpload';

export const MAX_PROFILE_IMAGE_SIZE = 2 * 1024 * 1024;

const BUCKET = 'profile-avatars';
const SIGNED_URL_DURATION = 60 * 60;

export const profileImageRepository = {
  async getCurrentUserId(): Promise<string> {
    const { data, error } =
      await supabase.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      throw new Error('NOT_AUTHENTICATED');
    }

    return data.user.id;
  },

  // Pridobi pot trenutne profilne fotografije.
  async getAvatarPath(
    userId: string
  ): Promise<string | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('avatar_path')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error('PROFILE_NOT_FOUND');
    }

    return data.avatar_path;
  },

  // Pridobi podpisani URL za prikaz fotografije.
  async getAvatarUrl(
    path: string | null
  ): Promise<string | null> {
    if (!path) return null;

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, SIGNED_URL_DURATION);

    if (error) return null;

    return data?.signedUrl ?? null;
  },

  // Naloži novo profilno fotografijo.
  async uploadAvatar(
    userId: string,
    image: ImageUpload
  ): Promise<string> {
    const extension = validateImageUpload(
      image,
      MAX_PROFILE_IMAGE_SIZE
    );

    const path =
      `${userId}/${Crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, image.data, {
        contentType: image.mimeType,
        upsert: false,
      });

    if (error) throw error;

    return path;
  },

  // Posodobi povezavo med profilom in fotografijo.
  async setAvatarPath(
    userId: string,
    path: string | null
  ): Promise<void> {
    const { data, error } = await supabase
      .from('profiles')
      .update({ avatar_path: path })
      .eq('id', userId)
      .select('id')
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error('PROFILE_NOT_FOUND');
    }
  },

  async removeAvatar(path: string): Promise<void> {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([path]);

    if (error) throw error;
  },
};