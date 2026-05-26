import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card, Avatar, Button } from '../components';
import { useAuthStore } from '../stores/authStore';

export function SettingsScreen({ navigation }: any) {
  const { colors, theme, toggleTheme } = useTheme();
  const { user, space, activeSpaceId, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const members = space?.expand?.members || [];
  const otherMembers = members.filter((m: any) => m.id !== user?.id);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar user={user} size={56} />
          {otherMembers.length > 0 && (
            <>
              <Text style={styles.heart}>💕</Text>
              <Avatar user={otherMembers[0]} size={56} />
            </>
          )}
        </View>
        <Text style={[styles.names, { color: colors.text }]}>
          {user?.name}{otherMembers.length > 0 ? ` & ${otherMembers[0].name}` : ''}
        </Text>
        {space && (
          <Text style={[styles.together, { color: colors.textSecondary }]}>
            Member of "{space.name}"
          </Text>
        )}
        <Button title="Edit Profile" onPress={() => { }} variant="outline" style={styles.editBtn} />
      </Card>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Spaces</Text>
      <Card>
        <Pressable onPress={() => navigation.navigate('YourSpaces')} style={styles.row}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>Manage Spaces</Text>
          <Text style={{ color: colors.textSecondary }}>→</Text>
        </Pressable>
      </Card>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
      <Card>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>Theme</Text>
          <Pressable onPress={toggleTheme} style={[styles.toggle, { backgroundColor: colors.primary }]}>
            <Text style={styles.toggleText}>{theme === 'light' ? '🌙 Dark' : '☀️ Light'}</Text>
          </Pressable>
        </View>
      </Card>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
      <Button title="Logout" onPress={handleLogout} variant="outline" style={styles.logoutBtn} />
      <Text style={[styles.version, { color: colors.textSecondary }]}>Version 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16 },
  profileCard: { alignItems: 'center', marginBottom: 24 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  heart: { fontSize: 24 },
  names: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  together: { fontSize: 14, marginBottom: 12 },
  editBtn: { alignSelf: 'stretch' },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 16 },
  toggle: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  toggleText: { color: '#fff', fontWeight: '600' },
  logoutBtn: { marginTop: 8 },
  version: { textAlign: 'center', marginTop: 24, fontSize: 12 },
});
