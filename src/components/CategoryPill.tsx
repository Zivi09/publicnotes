import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

interface CategoryPillProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}

export function CategoryPill({ label, selected, onPress }: CategoryPillProps) {
  const { colors } = useTheme();
  const content = (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <Text style={[styles.text, { color: selected ? colors.white : colors.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
  if (onPress) return <Pressable onPress={onPress}>{content}</Pressable>;
  return content;
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  text: { fontSize: 13, fontWeight: '600' },
});
