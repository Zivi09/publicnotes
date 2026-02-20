import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button } from '../components';
import { pb } from '../lib/pocketbase';
import { useAuthStore } from '../stores/authStore';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen({ route, navigation }: any) {
  const onForgotPassword = route.params?.onForgotPassword;
  const { colors } = useTheme();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const refreshAuth = useAuthStore((s) => s.refreshAuth);

  const validatePassword = (p: string) => {
    let s = 0;
    if (p.length >= 8) s += 25;
    if (/[A-Z]/.test(p)) s += 25;
    if (/[a-z]/.test(p)) s += 25;
    if (/[0-9]/.test(p)) s += 25;
    setPasswordStrength(s);
  };

  const handleForgotPassword = async () => {
    setError('');
    if (!email.trim() || !emailRegex.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      await pb.collection('users').requestPasswordReset(email);
      Alert.alert('Success', 'Check your email for the reset link');
      setMode('login');
    } catch (e: any) {
      setError(e?.message ?? 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (!emailRegex.test(email)) {
      setError('Invalid email');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Name is required');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await pb.collection('users').authWithPassword(email, password);
      } else {
        const created = await pb.collection('users').create({
          email,
          password,
          passwordConfirm: password,
          name: name.trim()
        });
        await pb.collection('users').authWithPassword(email, password);
      }
      await refreshAuth();
    } catch (e: any) {
      console.error('Login/Signup Error:', e);
      if (e?.status === 0 || e?.name === 'ClientResponseError' && !e.status) {
        setError('Network error: Cannot reach the server. Make sure your URL is correct.');
      } else {
        setError(e?.message ?? 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
        <LinearGradient colors={[colors.primary, colors.primaryDark]} style={styles.header}>
          <Text style={styles.headerEmoji}>💕</Text>
          <Text style={styles.headerTitle}>
            {mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create account' : 'Reset Password'}
          </Text>
        </LinearGradient>
        <View style={styles.form}>
          {mode === 'signup' && (
            <Input label="Name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
          )}
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {mode !== 'forgot' && (
            <Input
              label="Password"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                validatePassword(t);
              }}
              placeholder="••••••••"
              secureTextEntry
            />
          )}

          {mode === 'signup' && (
            <View style={[styles.strengthBar, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.strengthFill,
                  {
                    width: `${passwordStrength}%`,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            </View>
          )}

          {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}

          <Button
            title={mode === 'login' ? 'Login' : mode === 'signup' ? 'Sign Up' : 'Send Reset Link'}
            onPress={mode === 'forgot' ? handleForgotPassword : handleSubmit}
            disabled={loading}
            style={styles.submit}
          />

          <Pressable onPress={() => setMode(mode === 'login' ? 'signup' : 'login')} style={styles.toggle}>
            <Text style={{ color: colors.primary }}>
              {mode === 'login' ? "Don't have an account? Sign Up" : 'Back to Login'}
            </Text>
          </Pressable>

          {mode === 'login' && (
            <Pressable onPress={() => setMode('forgot')} style={styles.forgot}>
              <Text style={{ color: colors.primary }}>Forgot Password?</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingBottom: 40 },
  header: { paddingVertical: 48, alignItems: 'center' },
  headerEmoji: { fontSize: 48, marginBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff' },
  form: { padding: 24 },
  strengthBar: { height: 4, borderRadius: 2, marginBottom: 12, overflow: 'hidden' },
  strengthFill: { height: '100%', borderRadius: 2 },
  error: { marginBottom: 12, fontSize: 14 },
  submit: { marginTop: 8 },
  toggle: { marginTop: 16, alignItems: 'center' },
  forgot: { marginTop: 12, alignItems: 'center' },
});
