import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Dimensions } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Card, FAB, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import type { Note } from '../types';

const { width } = Dimensions.get('window');

const CATEGORY_COLORS: Record<string, { bg: string, text: string, border: string }> = {
  Travel: { bg: '#EDE7F6', text: '#7C4DFF', border: '#D1C4E9' },
  Personal: { bg: '#FCE4EC', text: '#E91E8C', border: '#F8BBD0' },
  Work: { bg: '#E3F2FD', text: '#2196F3', border: '#BBDEFB' },
  General: { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' },
};

export function NotesScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const { activeSpaceId } = useAuthStore();
  const { notes, loading, fetchNotes, subscribe } = useNotesStore();
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchNotes(activeSpaceId as any);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId as any, () => { });
  }, [activeSpaceId]);

  const filtered = notes.filter((n) => {
    const matchSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const pinnedNotes = filtered.filter(n => n.pinned);
  const otherNotes = filtered.filter(n => !n.pinned);

  const renderNoteCard = (note: Note) => {
    const cat = note.category || 'General';
    const catStyle = CATEGORY_COLORS[cat] || CATEGORY_COLORS.General;
    
    // Adjust colors for dark theme if needed
    const isDark = theme === 'dark';
    const cardBg = isDark ? '#242031' : '#F9F5FF';
    const cardBorder = isDark ? 'rgba(124, 77, 255, 0.2)' : catStyle.border;

    return (
      <Pressable key={note.id} onPress={() => navigation.navigate('NoteDetail', { note })}>
        <View style={[
          styles.noteCard, 
          { 
            backgroundColor: isDark ? '#242031' : (note.pinned ? '#F3E8FF' : '#FDF2F8'),
            borderColor: isDark ? 'rgba(255,255,255,0.05)' : (note.pinned ? '#E9D5FF' : '#FCE7F3'),
            borderWidth: 1,
          }
        ]}>
          <View style={styles.cardTop}>
            <View style={[styles.badge, { backgroundColor: catStyle.bg }]}>
              <Text style={[styles.badgeText, { color: catStyle.text }]}>{cat}</Text>
            </View>
            {note.pinned && (
              <MaterialCommunityIcons name="pin" size={18} color="#7C4DFF" style={styles.pinIcon} />
            )}
          </View>
          
          <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={1}>
            {note.title} {note.emoji || ''}
          </Text>
          
          <Text style={[styles.noteSnippet, { color: colors.textSecondary }]} numberOfLines={2}>
            {note.content}
          </Text>
          
          <Text style={[styles.noteDate, { color: colors.textSecondary }]}>
            {new Date(note.updated || note.created).toISOString().split('T')[0]}
          </Text>
        </View>
      </Pressable>
    );
  };

  if (loading && notes.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Notes</Text>
        <Pressable 
          onPress={() => navigation.navigate('NoteDetail', {})} 
          style={styles.addBtn}
        >
          <Ionicons name="add" size={32} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: theme === 'dark' ? '#242031' : '#F3F4F6' }]}>
        <Feather name="search" size={20} color={colors.textSecondary} />
        <TextInput
          placeholder="Search notes..."
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: colors.text }]}
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {pinnedNotes.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="pin-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>PINNED</Text>
            </View>
            <View style={styles.grid}>
              {pinnedNotes.map(renderNoteCard)}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>ALL NOTES</Text>
          <View style={styles.grid}>
            {otherNotes.map(renderNoteCard)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    marginBottom: 20,
  },
  headerTitle: { fontSize: 32, fontWeight: '800' },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#7C4DFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C4DFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 15,
    marginBottom: 24,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
  },
  scroll: { paddingHorizontal: 20, paddingBottom: 100 },
  section: { marginBottom: 32 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  sectionTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 1.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  noteCard: {
    width: (width - 56) / 2,
    borderRadius: 24,
    padding: 16,
    minHeight: 160,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  pinIcon: { transform: [{ rotate: '45deg' }] },
  noteTitle: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  noteSnippet: { fontSize: 13, lineHeight: 18, marginBottom: 12, opacity: 0.7 },
  noteDate: { fontSize: 11, fontWeight: '600', opacity: 0.5 },
});
