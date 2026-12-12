import React from 'react';
import { View, Image, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import type { User } from '../types';

interface AvatarProps {
  user?: User | null;
  size?: number;
  showBorder?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({ user, size = 40, showBorder = true, style }: AvatarProps) {
  const { colors } = useTheme();
  const initials =
    user?.name
      ?.split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?';
  const avatarUrl = user?.avatar;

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
        style,
      ]}
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.4, color: colors.primary }]}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  initials: { fontWeight: '600' },
});
