import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Dimensions } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, EmptyState, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { NOTE_CATEGORIES } from '../config/constants';
import type { Note } from '../types';

const { width } = Dimensions.get('window');

export function NotesScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const { activeSpaceId } = useAuthStore();
  const { notes, loading, fetchNotes, updateNote, subscribe } = useNotesStore();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    fetchNotes(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId);
  }, [activeSpaceId]);

  const filtered = notes.filter((n) => {
    const matchCategory = selectedCategory === 'All' || n.category === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  const pinnedNotes = filtered.filter((n) => n.isPinned);
  const otherNotes = filtered.filter((n) => !n.isPinned);

  const renderNoteCard = (note: Note) => {
    return (
      <Pressable
        key={note.id}
        onPress={() => navigation.navigate('NoteDetail', { note })}
        onLongPress={() => updateNote(note.id, { isPinned: !note.isPinned })}
      >
        <View
          style={[
            styles.noteCard,
            {
              backgroundColor: note.isPinned
                ? isDark
                  ? '#26201D'
                  : '#FDF9F6'
                : colors.surface,
              borderColor: note.isPinned ? colors.primary + '55' : colors.border,
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
              {note.category || 'Other'}
            </Text>
            <Pressable
              onPress={() => updateNote(note.id, { isPinned: !note.isPinned })}
              hitSlop={8}
            >
              <MaterialCommunityIcons
                name={note.isPinned ? 'pin' : 'pin-outline'}
                size={16}
                color={note.isPinned ? colors.primary : colors.textSecondary}
                style={note.isPinned ? styles.pinIcon : undefined}
              />
            </Pressable>
          </View>

          <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={2}>
            {note.emoji ? `${note.emoji} ` : ''}
            {note.title}
          </Text>

          <Text style={[styles.noteSnippet, { color: colors.textSecondary }]} numberOfLines={3}>
            {note.content || 'Tap to write...'}
          </Text>

          <View style={styles.cardBottom}>
            <Text style={[styles.noteDate, { color: colors.textSecondary }]}>
              {new Date(note.updated || note.created).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </Text>
            {note.pendingSync && (
              <View style={[styles.syncDot, { backgroundColor: colors.warning }]} />
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  if (loading && notes.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 52), paddingBottom: 155 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Notes</Text>
          <Text style={[styles.headerCount, { color: colors.textSecondary }]}>
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </Text>
        </View>

        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Feather name="search" size={16} color={colors.textSecondary} />
          <TextInput
            placeholder="Filter notes..."
            value={search}
            onChangeText={setSearch}
            style={[styles.searchInput, { color: colors.text }]}
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
        >
          {['All', ...NOTE_CATEGORIES].map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    selectedCategory === cat ? colors.primary : colors.surface,
                  borderColor:
                    selectedCategory === cat ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: selectedCategory === cat ? '#fff' : colors.textSecondary },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <EmptyState
            emoji="📝"
            title="No notes yet"
            subtitle="Capture thoughts, plans, and ideas — works offline too."
            actionLabel="Write a Note"
            onAction={() => navigation.navigate('NoteDetail', {})}
          />
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>PINNED</Text>
                <View style={styles.grid}>{pinnedNotes.map(renderNoteCard)}</View>
              </View>
            )}

            {otherNotes.length > 0 && (
              <View style={styles.section}>
                {pinnedNotes.length > 0 && (
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>ALL</Text>
                )}
                <View style={styles.grid}>{otherNotes.map(renderNoteCard)}</View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  headerCount: { fontSize: 13, fontWeight: '600' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15 },
  filterBar: { marginBottom: 20 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    marginRight: 8,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.3, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  noteCard: {
    width: (width - 52) / 2,
    borderRadius: 22,
    padding: 15,
    minHeight: 154,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  pinIcon: { transform: [{ rotate: '45deg' }] },
  noteTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6, lineHeight: 21 },
  noteSnippet: { fontSize: 13, lineHeight: 18, marginBottom: 12, flex: 1 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteDate: { fontSize: 11, fontWeight: '500' },
  syncDot: { width: 6, height: 6, borderRadius: 3 },
});
