import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Avatar, FAB, EmptyState } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useMemosStore } from '../stores/memosStore';
import { MEMO_MAX_LENGTH } from '../config/constants';
import type { Memo } from '../types';

export function MemosScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { memos, fetchMemos, addMemo, deleteMemo, addReaction, subscribe } = useMemosStore();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchMemos(activeSpaceId as any);
  }, [activeSpaceId]);
  useEffect(() => {
    return subscribe(activeSpaceId as any, () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
  }, [activeSpaceId]);

  const send = async () => {
    const text = content.trim();
    if (!text || !user) return;

    setSending(true);
    const payload = { spaceId: activeSpaceId ?? "", content: text.slice(0, MEMO_MAX_LENGTH), authorId: user.id };
    console.log('Sending memo payload:', payload);

    try {
      await addMemo(payload);
      setContent('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      console.error('Send Memo Error:', e);
      console.error('Error Data:', JSON.stringify(e.data, null, 2));
      Alert.alert('Error', e?.message ?? 'Failed to send memo');
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }: { item: Memo }) => {
    const isMe = item.authorId === user?.id;
    const author = item.expand?.authorId ?? (isMe ? user : null);
    return (
      <View style={[styles.bubbleWrap, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
        <Avatar user={author} size={32} />
        <View style={[styles.bubble, isMe ? { backgroundColor: colors.primaryLight } : { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <Text style={[styles.bubbleText, { color: colors.text }]}>{item.content}</Text>
          <View style={styles.bubbleFooter}>
            <Text style={[styles.time, { color: colors.textSecondary }]}>{formatTime(item.created)}</Text>
            <Pressable onPress={() => addReaction(item.id, user!.id, '❤️')}>
              <Text>❤️</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Our Memos</Text>
      {memos.length === 0 ? (
        <EmptyState emoji="💌" title="Leave sweet notes for each other" subtitle="Send a short memo (max 300 chars)" />
      ) : (
        <FlatList
          ref={listRef}
          data={memos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        />
      )}
      <View style={[styles.inputBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          value={content}
          onChangeText={setContent}
          placeholder="Write a memo..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text }]}
          multiline
          maxLength={MEMO_MAX_LENGTH}
        />
        <Text style={[styles.count, { color: colors.textSecondary }]}>{content.length}/{MEMO_MAX_LENGTH}</Text>
        <Pressable onPress={send} disabled={!content.trim() || sending} style={styles.sendBtn}>
          <Text style={styles.sendIcon}>✈️</Text>
        </Pressable>
      </View>
      <FAB onPress={() => listRef.current?.scrollToEnd({ animated: true })} icon="💭" />
    </View>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() !== now.toDateString()) return d.toLocaleDateString();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', margin: 16 },
  list: { padding: 16, paddingBottom: 100 },
  bubbleWrap: { flexDirection: 'row', marginBottom: 12, gap: 8 },
  bubbleLeft: { justifyContent: 'flex-start' },
  bubbleRight: { flexDirection: 'row-reverse', justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 16, borderWidth: 1 },
  bubbleText: { fontSize: 15 },
  bubbleFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  time: { fontSize: 11 },
  sectionHeader: { fontSize: 12, marginVertical: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, borderTopWidth: 1, gap: 8 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, maxHeight: 100, fontSize: 16 },
  count: { fontSize: 12 },
  sendBtn: { padding: 8 },
  sendIcon: { fontSize: 24 },
});
