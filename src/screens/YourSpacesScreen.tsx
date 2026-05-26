import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Card, Button } from '../components';
import { useAuthStore } from '../stores/authStore';
import type { Space } from '../types';

const { width } = Dimensions.get('window');

const SPACE_TYPE_EMOJI: Record<string, string> = {
  Couple: '💕',
  Family: '👨‍👩‍👧‍👦',
  Friends: '🎉',
  Work: '💼',
  Other: '✨',
};

export function YourSpacesScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user, mySpaces, activeSpaceId, setActiveSpace } = useAuthStore();

  const onSelectSpace = async (spaceId: string) => {
    await setActiveSpace(spaceId);
    navigation.navigate('Main');
  };

  const onSkipPersonal = async () => {
    await setActiveSpace(null);
    navigation.navigate('Main');
  };

  const onCreateSpace = () => {
    navigation.navigate('Pairing', { initialStep: 'create' });
  };

  const onJoinSpace = () => {
    navigation.navigate('Pairing', { initialStep: 'join' });
  };

  const memberCount = (s: Space) => s.expand?.members?.length ?? s.members?.length ?? 0;
  const typeLabel = (s: Space) => (s.type || 'Other').toLowerCase();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text style={[styles.welcomeText, { color: colors.text }]}>Welcome 👋</Text>
        <Text style={[styles.userName, { color: colors.primary }]}>{user?.name ?? 'Friend'}</Text>
      </View>

      <View style={styles.grid}>
        <Pressable 
          onPress={onCreateSpace} 
          style={[styles.box, { backgroundColor: '#E0D7FF', borderColor: 'rgba(0,0,0,0.05)' }]}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="add" size={32} color="#7C4DFF" />
          </View>
          <Text style={[styles.boxLabel, { color: '#7C4DFF' }]}>Create Space</Text>
        </Pressable>

        <Pressable 
          onPress={onJoinSpace} 
          style={[styles.box, { backgroundColor: '#FFD7E5', borderColor: 'rgba(0,0,0,0.05)' }]}
        >
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="login-variant" size={32} color="#E91E8C" />
          </View>
          <Text style={[styles.boxLabel, { color: '#E91E8C' }]}>Join Space</Text>
        </Pressable>
      </View>

      {mySpaces.length > 0 && (
        <View style={styles.spacesSection}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>YOUR SPACES</Text>
          {mySpaces.map((s) => (
            <Card
              key={s.id}
              onPress={() => onSelectSpace(s.id)}
              style={[styles.spaceCard, activeSpaceId === s.id && { borderColor: colors.primary, borderWidth: 2 }]}
            >
              <View style={styles.spaceRow}>
                <Text style={styles.spaceIcon}>{SPACE_TYPE_EMOJI[s.type] ?? SPACE_TYPE_EMOJI.Other}</Text>
                <View style={styles.spaceBody}>
                  <Text style={[styles.spaceName, { color: colors.text }]}>{s.name}</Text>
                  <Text style={[styles.spaceMeta, { color: colors.textSecondary }]}>
                    {memberCount(s)} members • {typeLabel(s)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </View>
            </Card>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        <Pressable 
          onPress={onSkipPersonal} 
          style={[styles.personalBtn, { backgroundColor: colors.surfaceVariant }]}
        >
          <Text style={[styles.personalText, { color: colors.text }]}>Skip for now (Personal Mode)</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 60, flexGrow: 1 },
  header: { marginBottom: 40, alignItems: 'center' },
  welcomeText: { fontSize: 28, fontWeight: '700', marginBottom: 4 },
  userName: { fontSize: 32, fontWeight: '800' },
  grid: { flexDirection: 'row', gap: 16, marginBottom: 40 },
  box: {
    flex: 1,
    height: 140,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  boxLabel: { fontSize: 16, fontWeight: '700' },
  spacesSection: { marginBottom: 32 },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 16, opacity: 0.6 },
  spaceCard: { marginBottom: 16, padding: 16 },
  spaceRow: { flexDirection: 'row', alignItems: 'center' },
  spaceIcon: { fontSize: 36, marginRight: 16 },
  spaceBody: { flex: 1 },
  spaceName: { fontSize: 18, fontWeight: '700' },
  spaceMeta: { fontSize: 14, marginTop: 4, opacity: 0.7 },
  footer: { marginTop: 'auto', paddingTop: 20 },
  personalBtn: {
    width: '100%',
    height: 64,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  personalText: { fontSize: 16, fontWeight: '600' },
});
