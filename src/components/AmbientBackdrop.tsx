import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export function AmbientBackdrop() {
  const { colors } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View
        style={[
          styles.orbTop,
          { backgroundColor: colors.ambientGlowPrimary },
        ]}
      />
      <View
        style={[
          styles.orbBottom,
          { backgroundColor: colors.ambientGlowSecondary },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orbTop: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  orbBottom: {
    position: 'absolute',
    bottom: 120,
    left: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
});
