import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Input, Button, GlassSurface } from '../components';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';

export function LoginScreen({ navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const refreshAuth = useAuthStore((s) => s.refreshAuth);

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Email needed', 'Please enter your email address first.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetError) throw resetError;
      Alert.alert('Email Sent', 'Check your inbox for a password reset link.');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginError) throw loginError;
      } else {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (signUpError) throw signUpError;

        if (signUpData.user) {
          await supabase.from('users').upsert({
            id: signUpData.user.id,
            name: name.trim(),
            email: email.trim(),
          });
        }
      }

      await refreshAuth();
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Main');
      }
    } catch (e: any) {
      setError(e?.message ?? 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <AmbientBackdrop />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 44), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() =>
              navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main')
            }
            style={[styles.closeBtn, { backgroundColor: colors.surfaceVariant }]}
          >
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.header}>
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoBox}
          >
            <Ionicons name="layers" size={34} color="#fff" />
          </LinearGradient>
          <Text style={[styles.brand, { color: colors.text }]}>TogetherSpace</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Sign in to back up your personal notes and collaborate in shared spaces
          </Text>
        </View>

        <GlassSurface borderRadius={28} style={{ width: '100%' }} contentStyle={styles.cardInner}>
          <View style={[styles.tabContainer, { backgroundColor: colors.surfaceVariant }]}>
            <Pressable
              onPress={() => setMode('login')}
              style={[
                styles.tab,
                mode === 'login' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'login' ? '#fff' : colors.textSecondary },
                ]}
              >
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('signup')}
              style={[
                styles.tab,
                mode === 'signup' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'signup' ? '#fff' : colors.textSecondary },
                ]}
              >
                Create Account
              </Text>
            </Pressable>
          </View>

          <View style={styles.form}>
            {mode === 'signup' && (
              <Input
                placeholder="Your Name"
                value={name}
                onChangeText={setName}
                leftIcon={<Feather name="user" size={18} color={colors.textSecondary} />}
              />
            )}
            <Input
              placeholder="name@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Feather name="mail" size={18} color={colors.textSecondary} />}
            />
            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              leftIcon={<Feather name="lock" size={18} color={colors.textSecondary} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Feather
                    name={showPassword ? 'eye' : 'eye-off'}
                    size={18}
                    color={colors.textSecondary}
                  />
                </Pressable>
              }
            />

            {mode === 'login' && (
              <Pressable onPress={handleForgotPassword} style={styles.forgotPass}>
                <Text style={[styles.forgotText, { color: colors.primary }]}>
                  Forgot Password?
                </Text>
              </Pressable>
            )}

            {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}

            <Button
              title={loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              onPress={handleSubmit}
              disabled={loading}
              style={styles.submitBtn}
            />

            <Pressable
              onPress={() =>
                navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main')
              }
              style={[styles.offlineBtn, { backgroundColor: colors.surfaceVariant }]}
            >
              <Ionicons name="cloud-offline-outline" size={17} color={colors.textSecondary} />
              <Text style={[styles.offlineText, { color: colors.text }]}>
                Continue Offline in Personal Space
              </Text>
            </Pressable>
          </View>
        </GlassSurface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  topBar: { width: '100%', alignItems: 'flex-end', marginBottom: 8 },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: { alignItems: 'center', marginBottom: 24 },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  brand: { fontSize: 28, fontWeight: '800', marginBottom: 6, letterSpacing: -0.5 },
  tagline: { fontSize: 14, textAlign: 'center', maxWidth: 280, lineHeight: 20 },
  cardInner: { padding: 20 },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    marginBottom: 18,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabText: { fontWeight: '700', fontSize: 14 },
  form: { width: '100%' },
  forgotPass: { alignSelf: 'flex-end', marginBottom: 14 },
  forgotText: { fontSize: 13, fontWeight: '600' },
  submitBtn: { width: '100%', borderRadius: 16, height: 52 },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 13,
    borderRadius: 16,
  },
  offlineText: { fontSize: 13, fontWeight: '600' },
  error: { fontSize: 13, textAlign: 'center', marginBottom: 12, fontWeight: '500' },
});
