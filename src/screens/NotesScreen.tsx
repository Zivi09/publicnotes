import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card, Avatar, FAB, EmptyState, CategoryPill, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { NOTE_CATEGORIES } from '../config/constants';
import type { Note } from '../types';

export function NotesScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { notes, loading, fetchNotes, deleteNote, subscribe } = useNotesStore();
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchNotes(activeSpaceId as any);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId as any, () => { });
  }, [activeSpaceId]);

  const filtered = notes.filter((n) => {
    const matchCat = category === 'All' || n.category === category;
    const matchSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const renderNote = ({ item }: { item: Note }) => {
    const author = item.expand?.authorId ?? user;
    const lastEditor = item.expand?.lastEditedBy;
    const bothEdited = lastEditor && author && lastEditor.id !== author.id;
    return (
      <Pressable onPress={() => navigation.navigate('NoteDetail', { note: item })}>
        <Card style={styles.noteCard}>
          <View style={styles.noteHeader}>
            <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
            <CategoryPill label={item.category ?? 'General'} />
          </View>
          <Text style={[styles.preview, { color: colors.textSecondary }]} numberOfLines={2}>{item.content || 'No content'}</Text>
          <View style={styles.noteFooter}>
            <Avatar user={author} size={24} showBorder={false} />
            {bothEdited && <Text style={styles.heart}>💕</Text>}
            <Text style={[styles.time, { color: colors.textSecondary }]}>{formatDate(item.updated)}</Text>
          </View>
        </Card>
      </Pressable>
    );
  };

  if (loading && notes.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Our Notes</Text>
      <View style={styles.chips}>
        {['All', ...NOTE_CATEGORIES].map((cat) => (
          <CategoryPill key={cat} label={cat} selected={category === cat} onPress={() => setCategory(cat)} />
        ))}
      </View>
      <TextInput
        placeholder="Search notes..."
        value={search}
        onChangeText={setSearch}
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
        placeholderTextColor={colors.textSecondary}
      />
      {filtered.length === 0 ? (
        <EmptyState
          emoji="📝"
          title="Start your first note together"
          subtitle="Create a note to share ideas and plans"
          actionLabel="Create Note"
          onAction={() => navigation.navigate('NoteDetail', {})}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderNote}
          contentContainerStyle={styles.list}
        />
      )}
      <FAB onPress={() => navigation.navigate('NoteDetail', {})} icon="➕" />
    </View>
  );
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString();
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', margin: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  search: { marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16 },
  list: { padding: 16, paddingBottom: 100 },
  noteCard: { marginBottom: 12 },
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  noteTitle: { fontSize: 16, fontWeight: '600', flex: 1 },
  preview: { fontSize: 14, marginBottom: 8 },
  noteFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heart: { fontSize: 12 },
  time: { fontSize: 12 },
});
