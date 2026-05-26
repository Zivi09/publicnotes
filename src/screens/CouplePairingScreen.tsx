import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, Card } from '../components';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function CouplePairingScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { user, refreshAuth } = useAuthStore();
  const initialStep = route.params?.initialStep as 'create' | 'join' | undefined;

  const [step, setStep] = useState<'choose' | 'create' | 'join'>(initialStep ?? 'choose');
  const [spaceName, setSpaceName] = useState('');
  const [code, setCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [paired, setPaired] = useState(false);

  const createSpace = async () => {
    if (!user || !spaceName.trim()) {
      setError('Enter a name for your space');
      return;
    }
    setLoading(true);
    setError('');
    try {
      let inviteCode = generateCode();
      
      const { data: space, error: spaceError } = await supabase
        .from('spaces')
        .insert({
          name: spaceName.trim(),
          invite_code: inviteCode,
          owner_id: user.id,
          type: 'Couple'
        })
        .select()
        .single();

      if (spaceError) throw spaceError;

      // Add as member
      await supabase.from('space_members').insert({
        space_id: space.id,
        user_id: user.id
      });

      // Update user's active space
      await supabase.from('users').update({ space_id: space.id }).eq('id', user.id);

      setCode(inviteCode);
      setStep('create');
      await refreshAuth();
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? 'Failed to create space');
    } finally {
      setLoading(false);
    }
  };

  const joinSpace = async () => {
    if (!user || !joinCode.trim() || joinCode.trim().length !== 6) {
      setError('Enter a 6-digit code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data: space, error: spaceError } = await supabase
        .from('spaces')
        .select('*')
        .eq('invite_code', joinCode.trim())
        .single();

      if (spaceError || !space) throw new Error('Invalid or expired code');

      // Add to space_members
      const { error: memberError } = await supabase
        .from('space_members')
        .upsert({
          space_id: space.id,
          user_id: user.id
        });

      if (memberError) throw memberError;

      // Update user's active space
      await supabase.from('users').update({ space_id: space.id }).eq('id', user.id);

      await refreshAuth();
      setPaired(true);
    } catch (e: any) {
      setError(e?.message ?? 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  };


  const copyCode = () => {
    Clipboard.setStringAsync(code);
  };

  if (paired) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={styles.emoji}>🏠</Text>
        <Text style={[styles.title, { color: colors.primary }]}>Welcome to your new Space!</Text>
        <Button title="Continue" onPress={async () => { await refreshAuth(); navigation.navigate('Main'); }} style={styles.btn} />
      </View>
    );
  }

  if (step === 'choose') {
    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.emoji}>✨</Text>
          <Text style={[styles.title, { color: colors.text }]}>Let's set up your Space</Text>
        </View>
        <Card onPress={() => setStep('create')} style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Create a New Space</Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>Start a new shared area for your group</Text>
        </Card>
        <Card onPress={() => setStep('join')} style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Join a Space</Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>Enter a code shared by someone else</Text>
        </Card>
        {initialStep && (
          <Button title="Back to Your Spaces" onPress={() => navigation.navigate('YourSpaces')} variant="outline" style={styles.btn} />
        )}
      </ScrollView>
    );
  }

  if (step === 'create') {
    if (code) {
      return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.emoji}>🎉</Text>
            <Text style={[styles.title, { color: colors.text }]}>Space Created!</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Share this code with others to join</Text>
          </View>
          <View style={[styles.codeBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.codeText, { color: colors.primary }]}>{code}</Text>
          </View>
          <Button title="Copy Code" onPress={copyCode} variant="secondary" style={styles.btn} />
          <Button title="Go to Dashboard" onPress={async () => { await refreshAuth(); navigation.navigate('Main'); }} style={styles.btn} />
        </ScrollView>
      );
    }

    return (
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.emoji}>🏠</Text>
          <Text style={[styles.title, { color: colors.text }]}>Name your Space</Text>
        </View>
        <Input
          placeholder="e.g. Our Happy Home"
          value={spaceName}
          onChangeText={setSpaceName}
          autoFocus
        />
        {error ? <Text style={[styles.err, { color: colors.error }]}>{error}</Text> : null}
        <Button title="Create Space" onPress={createSpace} disabled={loading} style={styles.btn} />
        <Button title="Back" onPress={() => (initialStep ? navigation.navigate('YourSpaces') : setStep('choose'))} variant="outline" style={styles.btn} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.emoji}>🔑</Text>
        <Text style={[styles.title, { color: colors.text }]}>Enter Invite Code</Text>
      </View>
      <Input
        placeholder="000000"
        value={joinCode}
        onChangeText={(t) => setJoinCode(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
      />
      {error ? <Text style={[styles.err, { color: colors.error }]}>{error}</Text> : null}
      <Button title="Join Space" onPress={joinSpace} disabled={loading} style={styles.btn} />
      <Button title="Back" onPress={() => (initialStep ? navigation.navigate('YourSpaces') : setStep('choose'))} variant="outline" style={styles.btn} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginTop: 8 },
  card: { marginBottom: 16, padding: 20 },
  cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  cardSub: { fontSize: 14 },
  codeBox: { padding: 32, borderRadius: 24, alignItems: 'center', marginBottom: 24 },
  codeText: { fontSize: 40, fontWeight: '800', letterSpacing: 10 },
  btn: { marginTop: 12, width: '100%' },
  err: { marginBottom: 12, textAlign: 'center' },
});
