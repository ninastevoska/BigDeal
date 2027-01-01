import { useState } from 'react';

import {
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';

type Props = {
  name: string;
  imageUrl?: string | null;
  size?: number;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

// Skupni prikaz profilne fotografije.
// Če fotografije ni ali se ne naloži,
// prikažemo začetnice uporabnika.
export function UserAvatar({
  name,
  imageUrl,
  size = 46,
}: Props) {
  const [failedUrl, setFailedUrl] =
    useState<string | null>(null);

  const showImage =
    Boolean(imageUrl) &&
    imageUrl !== failedUrl;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
        },
      ]}
      accessible={false}
    >
      {showImage && imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailedUrl(imageUrl)}
          accessible={false}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            {
              fontSize: Math.max(12, size * 0.34),
            },
          ]}
        >
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  initials: {
    fontWeight: '600',
    color: colors.primary,
  },
});