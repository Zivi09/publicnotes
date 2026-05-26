import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button, Card } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { supabase } from '../lib/supabase';
import { NOTE_CATEGORIES } from '../config/constants';
import type { Note } from '../types';

export function NoteDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { addNote, updateNote, deleteNote } = useNotesStore();
  const existing = route.params?.note as Note | undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [content, setContent] = useState(existing?.content ?? '');
  const [category, setCategory] = useState(existing?.category ?? NOTE_CATEGORIES[0]);
  const [collaboratorEmail, setCollaboratorEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      headerRight: existing
        ? () => (
          <Pressable
            onPress={async () => {
              Alert.alert('Delete note', 'Are you sure?', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteNote(existing.id);
                    navigation.goBack();
                  }
                },
              ]);
            }}
          >
            <Text style={{ color: colors.error, marginRight: 16 }}>Delete</Text>
          </Pressable>
        )
        : undefined,
    });
  }, [existing]);

  const save = async () => {
    if (!title.trim() || !user) return;
    setSaving(true);
    const targetSpaceId = activeSpaceId ?? null;

    try {
      if (existing) {
        await updateNote(existing.id, { title: title.trim(), content, category, lastEditedBy: user.id } as any);
      } else {
        await addNote({ spaceId: targetSpaceId, title: title.trim(), content, category, authorId: user.id } as any);
      }
      navigation.goBack();
    } catch (e: any) {
      console.error('Save Note Error:', e);
      Alert.alert('Error', e?.message ?? 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const addCollaborator = async () => {
    if (!existing || !collaboratorEmail.trim()) return;
    try {
      // Find user by email in public.users
      const { data: targetUser, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', collaboratorEmail.trim())
        .single();
      
      if (error || !targetUser) throw new Error('User not found');

      // For Supabase, we would need a junction table for granular sharing.
      // For now, we'll just log or handle in space context.
      Alert.alert('Info', `In Supabase, use Space Membership to collaborate with ${targetUser.name}`);
      setCollaboratorEmail('');
    } catch (e) {
      Alert.alert('Error', 'User not found or other error');
    }
  };


  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Input label="Title" value={title} onChangeText={setTitle} placeholder="Note title" />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
      <View style={styles.categories}>
        {NOTE_CATEGORIES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCategory(c)}
            style={[styles.catBtn, { backgroundColor: category === c ? colors.primary : colors.surface }]}
          >
            <Text style={{ color: category === c ? colors.white : colors.text }}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <Input
        label="Content"
        value={content}
        onChangeText={setContent}
        placeholder="Write your note..."
        multiline
        numberOfLines={8}
        style={{ minHeight: 120, textAlignVertical: 'top' }}
      />

      {existing && (
        <Card style={styles.collabBox}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Collaborators</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Input
                placeholder="Teammate Email"
                value={collaboratorEmail}
                onChangeText={setCollaboratorEmail}
                autoCapitalize="none"
              />
            </View>
            <Button title="Add" onPress={addCollaborator} style={styles.addBtn} />
          </View>
        </Card>
      )}

      <Button title="Save Note" onPress={save} disabled={saving} style={styles.save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  label: { marginBottom: 8, fontSize: 14 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  save: { marginTop: 16, marginBottom: 32 },
  collabBox: { marginTop: 24, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addBtn: { marginTop: 0 },
});
