import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, KeyboardAvoidingView, Platform, Alert, Dimensions, useColorScheme } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button } from '../components';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { darkColors, lightColors } from '../theme/colors';

const { width } = Dimensions.get('window');

export function LoginScreen({ route }: any) {
  const systemScheme = useColorScheme();
  const { colors: themeColors, theme, setTheme } = useTheme();
  
  // Per user request: use dark aesthetic if phone is in light mode
  const isSystemLight = systemScheme === 'light';
  const activeColors = isSystemLight ? darkColors : themeColors;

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
      Alert.alert('Error', 'Please enter your email address first');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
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
      setError('Please enter your credentials');
      return;
    }


    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (loginError) throw loginError;
      } else {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });
        
        if (signUpError) throw signUpError;
        
        if (signUpData.user) {
          // Manually create profile in public.users
          const { error: profileError } = await supabase
            .from('users')
            .insert({
              id: signUpData.user.id,
              name: name.trim(),
              email: email,
            });
          
          if (profileError) {
            console.error('Profile creation error:', profileError);
          }
        }
      }
      await refreshAuth();
    } catch (e: any) {
      console.error('Auth Error:', e);
      setError(e?.message ?? 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDummySocialLogin = async (provider: string) => {
    setLoading(true);
    try {
      // For real projects, use supabase.auth.signInWithOAuth()
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const dummyUser = {
        id: 'dummy-social-user',
        email: `${provider.toLowerCase()}@example.com`,
        name: `${provider} User`,
        avatar: '',
        spaceId: '',
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
      };
      
      useAuthStore.setState({ user: dummyUser as any, isLoaded: true });
      Alert.alert('Social Login', `Logged in via ${provider} (Demo Mode)`);
    } catch (e) {
      setError('Social login failed');
    } finally {
      setLoading(false);
    }
  };


  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView 
        contentContainerStyle={[styles.scroll, { backgroundColor: activeColors.background }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <LinearGradient
            colors={[activeColors.primary, activeColors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoBox}
          >
            <Ionicons name="heart" size={42} color="#fff" />
          </LinearGradient>
          <Text style={[styles.brand, { color: activeColors.text }]}>TogetherSpace</Text>
          <Text style={[styles.tagline, { color: activeColors.textSecondary }]}>Stay connected with the ones you love</Text>
        </View>

        <View style={[styles.card, { backgroundColor: activeColors.surface }]}>
          <View style={[styles.tabContainer, { backgroundColor: activeColors.surfaceVariant }]}>
            <Pressable 
              onPress={() => setMode('login')}
              style={[
                styles.tab, 
                mode === 'login' && { backgroundColor: activeColors.primary, shadowColor: activeColors.primary, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 }
              ]}
            >
              <Text style={[styles.tabText, { color: mode === 'login' ? activeColors.white : activeColors.textSecondary }]}>Sign In</Text>
            </Pressable>
            <Pressable 
              onPress={() => setMode('signup')}
              style={[
                styles.tab, 
                mode === 'signup' && { backgroundColor: activeColors.primary, shadowColor: activeColors.primary, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 }
              ]}
            >
              <Text style={[styles.tabText, { color: mode === 'signup' ? activeColors.white : activeColors.textSecondary }]}>Sign Up</Text>
            </Pressable>
          </View>

          <View style={styles.form}>
            {mode === 'signup' && (
              <Input
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
                leftIcon={<Feather name="user" size={20} color={activeColors.textSecondary} />}
                style={{ backgroundColor: activeColors.surfaceVariant, color: activeColors.text }}
                placeholderTextColor={activeColors.textSecondary}
              />
            )}
            <Input
              placeholder="alex@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Feather name="mail" size={20} color={activeColors.textSecondary} />}
              style={{ backgroundColor: activeColors.surfaceVariant, color: activeColors.text }}
              placeholderTextColor={activeColors.textSecondary}
            />
            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              leftIcon={<Feather name="lock" size={20} color={activeColors.textSecondary} />}
              rightIcon={
                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Feather 
                    name={showPassword ? "eye" : "eye-off"} 
                    size={20} 
                    color={activeColors.textSecondary} 
                  />
                </Pressable>
              }
              style={{ backgroundColor: activeColors.surfaceVariant, color: activeColors.text }}
              placeholderTextColor={activeColors.textSecondary}
            />

            {mode === 'login' && (
              <Pressable onPress={handleForgotPassword} style={styles.forgotPass}>
                <Text style={[styles.forgotText, { color: activeColors.primary }]}>Forgot Password?</Text>
              </Pressable>
            )}

            {error ? <Text style={[styles.error, { color: activeColors.error }]}>{error}</Text> : null}

            <Button
              title={mode === 'login' ? 'Sign In' : 'Create Account'}
              onPress={handleSubmit}
              disabled={loading}
              style={styles.submitBtn}
            />

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: activeColors.border }]} />
              <Text style={[styles.dividerText, { color: activeColors.textSecondary }]}>or continue with</Text>
              <View style={[styles.dividerLine, { backgroundColor: activeColors.border }]} />
            </View>

            <View style={styles.socialRow}>
              <Pressable 
                onPress={() => handleDummySocialLogin('Google')}
                style={[styles.socialBtn, { backgroundColor: activeColors.surfaceVariant }]}
              >
                <Ionicons name="logo-google" size={20} color={activeColors.text} />
                <Text style={[styles.socialText, { color: activeColors.text }]}>Google</Text>
              </Pressable>
              <Pressable 
                onPress={() => handleDummySocialLogin('Apple')}
                style={[styles.socialBtn, { backgroundColor: activeColors.surfaceVariant }]}
              >
                <Ionicons name="logo-apple" size={20} color={activeColors.text} />
                <Text style={[styles.socialText, { color: activeColors.text }]}>Apple</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Text style={[styles.footerText, { color: activeColors.textSecondary }]}>
          By continuing you agree to our Terms & Privacy Policy
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#E91E8C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  brand: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    opacity: 0.8,
  },
  card: {
    width: '100%',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 6,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    fontWeight: '700',
    fontSize: 15,
  },
  form: {
    width: '100%',
  },
  forgotPass: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    width: '100%',
    borderRadius: 18,
    height: 60,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    opacity: 0.3,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: 13,
    opacity: 0.5,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 18,
    gap: 10,
  },
  socialText: {
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '500',
  },
  footerText: {
    marginTop: 40,
    fontSize: 13,
    textAlign: 'center',
    opacity: 0.6,
  },
});
