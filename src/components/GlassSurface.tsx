import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';

interface GlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  borderRadius?: number;
}

export function GlassSurface({
  children,
  style,
  contentStyle,
  borderRadius = 24,
}: GlassSurfaceProps) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <View
      style={[
        styles.outer,
        {
          borderRadius,
          borderColor: colors.glassBorder,
          shadowColor: isDark ? '#000' : '#1C1917',
          backgroundColor: colors.glassBg,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={[colors.glassSheenStart, colors.glassSheenEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
      {/* Top specular glass rim */}
      <View
        pointerEvents="none"
        style={[
          styles.topSpecular,
          {
            backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.9)',
          },
        ]}
      />
      <View
        style={[
          styles.innerBorder,
          { borderRadius, borderColor: colors.glassInnerBorder },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    opacity: 0.75,
  },
  innerBorder: {
    borderWidth: 0.5,
  },
});
