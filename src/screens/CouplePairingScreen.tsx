import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, Card } from '../components';
import { useAuthStore } from '../stores/authStore';
import { SPACE_TYPES } from '../config/constants';
import type { SpaceType } from '../types';

const TYPE_EMOJI: Record<SpaceType, string> = {
  Family: '👨‍👩‍👧‍👦',
  Friends: '🎉',
  Work: '💼',
  Couple: '💕',
  Other: '✨',
};

export function CouplePairingScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, createSpace: createSpaceAction, joinSpaceByCode } = useAuthStore();
  const initialStep = route.params?.initialStep as 'create' | 'join' | undefined;

  const [step, setStep] = useState<'choose' | 'create' | 'join'>(initialStep ?? 'choose');
  const [spaceName, setSpaceName] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceType>('Family');
  const [code, setCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pairedSpaceName, setPairedSpaceName] = useState('');

  const handleCreateSpace = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    if (!spaceName.trim()) {
      setError('Enter a name for your space');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const created = await createSpaceAction(spaceName.trim(), spaceType);
      setCode(created.inviteCode);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create space');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSpace = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    if (!joinCode.trim() || joinCode.trim().length !== 6) {
      setError('Enter a 6-digit invite code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const joined = await joinSpaceByCode(joinCode.trim());
      setPairedSpaceName(joined.name);
    } catch (e: any) {
      setError(e?.message ?? 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(code);
    Alert.alert('Copied', `Invite code ${code} copied to clipboard`);
  };

  if (pairedSpaceName) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={styles.emoji}>🏠</Text>
        <Text style={[styles.title, { color: colors.primary }]}>
          Joined "{pairedSpaceName}"!
        </Text>
        <Button
          title="Open Space"
          onPress={() => navigation.navigate('Main')}
          style={styles.btn}
        />
      </View>
    );
  }

  if (step === 'choose') {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top + 20, 56) }]}
      >
        <View style={styles.header}>
          <Text style={styles.emoji}>✨</Text>
          <Text style={[styles.title, { color: colors.text }]}>Create or Join a Space</Text>
        </View>
        <Card onPress={() => setStep('create')} style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Create a Shared Space</Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            Start a workspace for family, friends, office, or couple
          </Text>
        </Card>
        <Card onPress={() => setStep('join')} style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Join via Invite Code</Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            Enter a 6-digit code shared by a member
          </Text>
        </Card>
        <Button
          title="Back"
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.btn}
        />
      </ScrollView>
    );
  }

  if (step === 'create') {
    if (code) {
      return (
        <ScrollView
          style={[styles.container, { backgroundColor: colors.background }]}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: Math.max(insets.top + 20, 56) },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.emoji}>🎉</Text>
            <Text style={[styles.title, { color: colors.text }]}>Space Created!</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Share this 6-digit code with others to invite them
            </Text>
          </View>
          <View style={[styles.codeBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.codeText, { color: colors.primary }]}>{code}</Text>
          </View>
          <Button title="Copy Invite Code" onPress={copyCode} variant="secondary" style={styles.btn} />
          <Button
            title="Open Space"
            onPress={() => navigation.navigate('Main')}
            style={styles.btn}
          />
        </ScrollView>
      );
    }

    return (
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top + 20, 56) }]}
      >
        <View style={styles.header}>
          <Text style={styles.emoji}>{TYPE_EMOJI[spaceType]}</Text>
          <Text style={[styles.title, { color: colors.text }]}>Name your Space</Text>
        </View>

        <Input
          placeholder="e.g. Family Hub, Design Team, Trip Squad"
          value={spaceName}
          onChangeText={setSpaceName}
          autoFocus
        />

        <Text style={[styles.typeLabel, { color: colors.textSecondary }]}>SPACE TYPE</Text>
        <View style={styles.typeRow}>
          {SPACE_TYPES.map((t) => (
            <Pressable
              key={t}
              onPress={() => setSpaceType(t)}
              style={[
                styles.typeChip,
                {
                  backgroundColor: spaceType === t ? colors.primary : colors.surface,
                  borderColor: spaceType === t ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: spaceType === t ? '#fff' : colors.text, fontWeight: '600' }}>
                {TYPE_EMOJI[t]} {t}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={[styles.err, { color: colors.error }]}>{error}</Text> : null}
        <Button
          title={loading ? 'Creating...' : 'Create Space'}
          onPress={handleCreateSpace}
          disabled={loading}
          style={styles.btn}
        />
        <Button
          title="Back"
          onPress={() => (initialStep ? navigation.goBack() : setStep('choose'))}
          variant="outline"
          style={styles.btn}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top + 20, 56) }]}
    >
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
        autoFocus
      />
      {error ? <Text style={[styles.err, { color: colors.error }]}>{error}</Text> : null}
      <Button
        title={loading ? 'Joining...' : 'Join Space'}
        onPress={handleJoinSpace}
        disabled={loading}
        style={styles.btn}
      />
      <Button
        title="Back"
        onPress={() => (initialStep ? navigation.goBack() : setStep('choose'))}
        variant="outline"
        style={styles.btn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 28 },
  emoji: { fontSize: 56, marginBottom: 14 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 8 },
  card: { marginBottom: 14, padding: 20 },
  cardTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  cardSub: { fontSize: 13 },
  typeLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  codeBox: { padding: 28, borderRadius: 24, alignItems: 'center', marginBottom: 20 },
  codeText: { fontSize: 38, fontWeight: '800', letterSpacing: 10 },
  btn: { marginTop: 12, width: '100%' },
  err: { marginBottom: 12, textAlign: 'center', fontWeight: '600' },
});
