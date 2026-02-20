import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';

interface FABProps {
  onPress: () => void;
  icon?: string;
  label?: string;
}

export function FAB({ onPress, icon = '➕', label }: FABProps) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={styles.fab}>
      <LinearGradient
        colors={[colors.primary, colors.primaryDark]}
        style={styles.gradient}
      >
        <Text style={styles.icon}>{icon}</Text>
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  gradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { fontSize: 24 },
  label: { color: '#fff', fontSize: 12, marginTop: 2 },
});
