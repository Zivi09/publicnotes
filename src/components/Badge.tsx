import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface BadgeProps {
  count: number;
  variant?: 'default' | 'error';
}

export function Badge({ count, variant = 'default' }: BadgeProps) {
  const { colors } = useTheme();
  const bg = variant === 'error' ? colors.error : colors.primary;
  if (count <= 0) return null;
  const display = count > 99 ? '99+' : String(count);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={styles.text}>{display}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  text: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
