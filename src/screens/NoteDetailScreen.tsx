import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { NOTE_CATEGORIES } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { Note } from '../types';

const EMOJI_PICKS = ['📝', '💡', '🏠', '✈️', '💼', '❤️', '📌', '🎉'];

export function NoteDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { addNote, updateNote, deleteNote } = useNotesStore();
  const existing = route.params?.note as Note | undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [content, setContent] = useState(existing?.content ?? '');
  const [category, setCategory] = useState(existing?.category ?? NOTE_CATEGORIES[0]);
  const [emoji, setEmoji] = useState(existing?.emoji ?? '');
  const [isPinned, setIsPinned] = useState(existing?.isPinned ?? false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: existing ? 'Edit Note' : 'New Note',
      headerRight: existing
        ? () => (
            <Pressable
              onPress={() => {
                Alert.alert('Delete note', 'Are you sure you want to delete this note?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteNote(existing.id);
                      navigation.goBack();
                    },
                  },
                ]);
              }}
            >
              <Text style={{ color: colors.error, fontWeight: '700', marginRight: 12 }}>
                Delete
              </Text>
            </Pressable>
          )
        : undefined,
    });
  }, [existing]);

  const save = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a title for your note.');
      return;
    }
    setSaving(true);
    try {
      const authorId = user?.id || LOCAL_GUEST_ID;
      if (existing) {
        await updateNote(existing.id, {
          title: title.trim(),
          content,
          category,
          emoji: emoji || undefined,
          isPinned,
          lastEditedBy: authorId,
        });
      } else {
        await addNote({
          spaceId: activeSpaceId ?? null,
          title: title.trim(),
          content,
          category,
          emoji: emoji || undefined,
          isPinned,
          authorId,
        });
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.topActions}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
          {EMOJI_PICKS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(emoji === e ? '' : e)}
              style={[
                styles.emojiBtn,
                {
                  backgroundColor: emoji === e ? colors.primary + '25' : colors.surface,
                  borderColor: emoji === e ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 18 }}>{e}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable
          onPress={() => setIsPinned(!isPinned)}
          style={[
            styles.pinToggle,
            {
              backgroundColor: isPinned ? '#7C4DFF20' : colors.surface,
              borderColor: isPinned ? '#7C4DFF' : colors.border,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={isPinned ? 'pin' : 'pin-outline'}
            size={18}
            color={isPinned ? '#7C4DFF' : colors.textSecondary}
          />
          <Text style={{ color: isPinned ? '#7C4DFF' : colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
            {isPinned ? 'Pinned' : 'Pin'}
          </Text>
        </Pressable>
      </View>

      <Input label="Title" value={title} onChangeText={setTitle} placeholder="Note title" />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
      <View style={styles.categories}>
        {NOTE_CATEGORIES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCategory(c)}
            style={[
              styles.catBtn,
              { backgroundColor: category === c ? colors.primary : colors.surface },
            ]}
          >
            <Text style={{ color: category === c ? colors.white : colors.text, fontWeight: '600' }}>
              {c}
            </Text>
          </Pressable>
        ))}
      </View>

      <Input
        label="Content"
        value={content}
        onChangeText={setContent}
        placeholder="Write your note..."
        multiline
        numberOfLines={10}
        style={{ minHeight: 160, textAlignVertical: 'top' }}
      />

      {existing?.author?.name ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Created by {existing.author.name}
          {existing.editor?.name ? ` • Last edited by ${existing.editor.name}` : ''}
        </Text>
      ) : null}

      <Button
        title={saving ? 'Saving...' : 'Save Note'}
        onPress={save}
        disabled={saving}
        style={styles.save}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  emojiBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: { marginBottom: 8, fontSize: 13, fontWeight: '600', textTransform: 'uppercase' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  meta: { fontSize: 12, marginTop: 4, marginBottom: 8 },
  save: { marginTop: 12, marginBottom: 32 },
});
