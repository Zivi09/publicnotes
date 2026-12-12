import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';

export function SplashScreen({ onReady }: { onReady: () => void }) {
  const { colors } = useTheme();
  const { loadAuth, isLoaded } = useAuthStore();

  useEffect(() => {
    loadAuth();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      onReady();
    }
  }, [isLoaded]);

  return (
    <LinearGradient colors={[colors.primary, colors.primaryDark]} style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconBox}>
          <Ionicons name="layers" size={44} color="#fff" />
        </View>
        <Text style={styles.title}>TogetherSpace</Text>
        <Text style={styles.tagline}>Personal & shared spaces, even offline</Text>
        <View style={styles.spinner}>
          <LoadingSpinner />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center', paddingHorizontal: 24 },
  iconBox: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  tagline: { fontSize: 15, color: 'rgba(255,255,255,0.9)', marginTop: 6, marginBottom: 24 },
  spinner: { marginTop: 12 },
});
