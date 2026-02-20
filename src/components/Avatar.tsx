import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { getFileUrl } from '../lib/pocketbase';
import { pb } from '../lib/pocketbase';
import type { User } from '../types';

interface AvatarProps {
  user: User | null;
  size?: number;
  showBorder?: boolean;
}

export function Avatar({ user, size = 40, showBorder = true }: AvatarProps) {
  const { colors } = useTheme();
  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) ?? '?';
  const avatarUrl = user?.avatar
    ? getFileUrl({ id: user.id, collectionId: 'users' } as any, user.avatar)
    : null;

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primaryLight,
          borderWidth: showBorder ? 2 : 0,
          borderColor: colors.primary,
        },
      ]}
    >
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={[styles.img, { width: size, height: size, borderRadius: size / 2 }]} />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.4, color: colors.primary }]}>{initials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  img: {},
  initials: { fontWeight: '600' },
});
