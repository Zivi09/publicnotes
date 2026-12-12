import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Card, GlassSurface } from '../components';
import { useAuthStore } from '../stores/authStore';
import type { Space } from '../types';

function spaceIconName(type?: string): keyof typeof Ionicons.glyphMap {
  if (type === 'Couple') return 'heart-outline';
  if (type === 'Family') return 'home-outline';
  if (type === 'Friends') return 'people-outline';
  if (type === 'Work') return 'briefcase-outline';
  return 'sparkles-outline';
}

export function YourSpacesScreen({ navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, isGuest, mySpaces, activeSpaceId, setActiveSpace } = useAuthStore();

  const onSelectSpace = async (spaceId: string | null) => {
    await setActiveSpace(spaceId);
    navigation.navigate('Main');
  };

  const onCreateSpace = () => {
    if (isGuest) {
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Pairing', { initialStep: 'create' });
  };

  const onJoinSpace = () => {
    if (isGuest) {
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Pairing', { initialStep: 'join' });
  };

  const memberCount = (s: Space) => s.members?.length ?? 1;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top + 16, 52) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.welcomeText, { color: colors.text }]}>Spaces</Text>
          <Text style={[styles.userName, { color: colors.textSecondary }]}>
            {isGuest ? 'Offline Guest' : user?.name || user?.email}
          </Text>
        </View>

        <View style={styles.grid}>
          <Pressable onPress={onCreateSpace} style={{ flex: 1 }}>
            <GlassSurface borderRadius={22} contentStyle={styles.boxInner}>
              <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="add" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.boxLabel, { color: colors.text }]}>New Space</Text>
              <Text style={[styles.boxSub, { color: colors.textSecondary }]}>
                Family, Work, Friends
              </Text>
            </GlassSurface>
          </Pressable>

          <Pressable onPress={onJoinSpace} style={{ flex: 1 }}>
            <GlassSurface borderRadius={22} contentStyle={styles.boxInner}>
              <View style={[styles.iconCircle, { backgroundColor: colors.surfaceVariant }]}>
                <Ionicons name="key-outline" size={20} color={colors.text} />
              </View>
              <Text style={[styles.boxLabel, { color: colors.text }]}>Join Space</Text>
              <Text style={[styles.boxSub, { color: colors.textSecondary }]}>
                Enter 6-digit code
              </Text>
            </GlassSurface>
          </Pressable>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PERSONAL</Text>
        <Card
          onPress={() => onSelectSpace(null)}
          style={[
            styles.spaceCard,
            !activeSpaceId && { borderColor: colors.primary, borderWidth: 1.5 },
          ]}
        >
          <View style={styles.spaceRow}>
            <View style={[styles.spaceIconWrap, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="person-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.spaceBody}>
              <Text style={[styles.spaceName, { color: colors.text }]}>Personal Space</Text>
              <Text style={[styles.spaceMeta, { color: colors.textSecondary }]}>
                Private notes, reminders, memos & photos · Offline ready
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </View>
        </Card>

        {mySpaces.length > 0 && (
          <View style={styles.spacesSection}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              SHARED SPACES
            </Text>
            {mySpaces.map((s) => (
              <Card
                key={s.id}
                onPress={() => onSelectSpace(s.id)}
                style={[
                  styles.spaceCard,
                  activeSpaceId === s.id && { borderColor: colors.primary, borderWidth: 1.5 },
                ]}
              >
                <View style={styles.spaceRow}>
                  <View style={[styles.spaceIconWrap, { backgroundColor: colors.surfaceVariant }]}>
                    <Ionicons name={spaceIconName(s.type)} size={20} color={colors.primary} />
                  </View>
                  <View style={styles.spaceBody}>
                    <Text style={[styles.spaceName, { color: colors.text }]}>{s.name}</Text>
                    <Text style={[styles.spaceMeta, { color: colors.textSecondary }]}>
                      {memberCount(s)} member{memberCount(s) === 1 ? '' : 's'} · {s.type} · Code{' '}
                      {s.inviteCode}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 14),
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceVariant }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
          <Text style={[styles.backText, { color: colors.text }]}>Back</Text>
        </Pressable>
        {isGuest && (
          <Pressable
            onPress={() => navigation.navigate('Login')}
            style={[styles.signInBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="cloud-outline" size={18} color="#fff" />
            <Text style={styles.signInText}>Sign In</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 110 },
  header: { marginBottom: 22 },
  welcomeText: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  userName: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  grid: { flexDirection: 'row', gap: 12, marginBottom: 26 },
  boxInner: { padding: 16, alignItems: 'flex-start' },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  boxLabel: { fontSize: 15, fontWeight: '700' },
  boxSub: { fontSize: 12, marginTop: 2 },
  spacesSection: { marginTop: 12 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  spaceCard: { marginBottom: 10, padding: 14 },
  spaceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  spaceIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spaceBody: { flex: 1 },
  spaceName: { fontSize: 16, fontWeight: '700' },
  spaceMeta: { fontSize: 12, marginTop: 2 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  backBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
  },
  backText: { fontSize: 15, fontWeight: '700' },
  signInBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
  },
  signInText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
