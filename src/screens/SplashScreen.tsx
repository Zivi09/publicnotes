import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';

export function SplashScreen({ onReady }: { onReady: () => void }) {
  const { colors } = useTheme();
  const { loadAuth, user, spaceId, isLoaded } = useAuthStore();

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
        <Text style={styles.logo}>💕</Text>
        <Text style={styles.title}>Together</Text>
        <Text style={styles.tagline}>Together, Forever</Text>
        <View style={styles.spinner}>
          <LoadingSpinner />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center' },
  logo: { fontSize: 72, marginBottom: 8 },
  title: { fontSize: 32, fontWeight: '700', color: '#fff' },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.9)', marginBottom: 32 },
  spinner: { marginTop: 24 },
});
