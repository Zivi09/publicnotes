import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Avatar, EmptyState } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useMemosStore } from '../stores/memosStore';
import { MEMO_MAX_LENGTH, MEMO_REACTIONS } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { Memo } from '../types';

export function MemosScreen({ route }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { user, activeSpaceId, space } = useAuthStore();
  const { memos, fetchMemos, addMemo, deleteMemo, toggleReaction, subscribe } = useMemosStore();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [reactingMemoId, setReactingMemoId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    fetchMemos(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId, () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
  }, [activeSpaceId]);

  useEffect(() => {
    if (route.params?.focusInput) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [route.params?.focusInput]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const s1 = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const s2 = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const currentUserId = user?.id || LOCAL_GUEST_ID;

  const send = async () => {
    const text = content.trim();
    if (!text) return;
    setSending(true);
    try {
      await addMemo({
        spaceId: activeSpaceId ?? null,
        content: text.slice(0, MEMO_MAX_LENGTH),
        authorId: currentUserId,
      });
      setContent('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to send memo');
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = (item: Memo) => {
    if (item.authorId !== currentUserId) return;
    Alert.alert('Delete memo', 'Remove this memo?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMemo(item.id) },
    ]);
  };

  const renderMemo = ({ item }: { item: Memo }) => {
    const isMe = item.authorId === currentUserId;
    const author = item.author ?? (isMe ? user : undefined);

    const reactionEntries = Object.values(item.reactions || {}).reduce<Record<string, number>>(
      (acc, emoji) => {
        acc[emoji] = (acc[emoji] || 0) + 1;
        return acc;
      },
      {}
    );

    return (
      <View style={[styles.memoRow, isMe ? styles.memoRowMe : styles.memoRowThem]}>
        {!isMe && <Avatar user={author ?? null} size={30} showBorder={false} style={styles.memoAvatar} />}
        <View style={styles.memoContentWrap}>
          {!isMe && (
            <Text style={[styles.senderName, { color: colors.textSecondary }]}>
              {author?.name?.split(' ')[0] ?? 'Member'}
            </Text>
          )}

          <Pressable
            onPress={() => setReactingMemoId(reactingMemoId === item.id ? null : item.id)}
            onLongPress={() => confirmDelete(item)}
            style={[
              styles.bubble,
              isMe
                ? { backgroundColor: colors.primary, borderBottomRightRadius: 6 }
                : {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderBottomLeftRadius: 6,
                  },
            ]}
          >
            <Text style={[styles.memoText, { color: isMe ? '#FFFFFF' : colors.text }]}>
              {item.content}
            </Text>
          </Pressable>

          {reactingMemoId === item.id && (
            <View
              style={[
                styles.reactionBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isMe && { alignSelf: 'flex-end' },
              ]}
            >
              {MEMO_REACTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    toggleReaction(item.id, currentUserId, emoji);
                    setReactingMemoId(null);
                  }}
                  style={styles.reactionOption}
                >
                  <Text style={{ fontSize: 17 }}>{emoji}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={[styles.bubbleFooter, isMe && { alignSelf: 'flex-end' }]}>
            {Object.entries(reactionEntries).map(([emoji, count]) => (
              <Pressable
                key={emoji}
                onPress={() => toggleReaction(item.id, currentUserId, emoji)}
                style={[styles.reactionBadge, { backgroundColor: colors.surfaceVariant }]}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
                <Text style={[styles.reactionCount, { color: colors.textSecondary }]}>{count}</Text>
              </Pressable>
            ))}
            <Text style={[styles.memoTime, { color: colors.textSecondary }]}>
              {formatTime(item.created)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const dockSpacer = keyboardVisible
    ? Math.max(insets.bottom, 8)
    : Math.max(insets.bottom, 10) + 114;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
      <AmbientBackdrop />
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top + 16, 52), borderBottomColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Memos</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {space ? space.name : 'Personal'} · {memos.length} memo{memos.length === 1 ? '' : 's'}
          </Text>
        </View>
        <View style={styles.avatars}>
          {(space?.members || []).slice(0, 3).map((m, i) => (
            <Avatar
              key={m.id}
              user={m}
              size={28}
              showBorder={false}
              style={{
                marginLeft: i === 0 ? 0 : -8,
                borderColor: colors.background,
                borderWidth: 2,
              }}
            />
          ))}
        </View>
      </View>

      {memos.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState
            emoji="💬"
            title="A quiet space for quick memos"
            subtitle="Drop thoughts, reminders, or links — tap any memo to react."
          />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={memos}
          keyExtractor={(item) => item.id}
          renderItem={renderMemo}
          contentContainerStyle={styles.memoList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
        />
      )}

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: dockSpacer,
          },
        ]}
      >
        <View
          style={[
            styles.inputContainer,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TextInput
            ref={inputRef}
            placeholder="Write a quick memo..."
            value={content}
            onChangeText={setContent}
            style={[styles.input, { color: colors.text }]}
            placeholderTextColor={colors.textSecondary}
            multiline
            maxLength={MEMO_MAX_LENGTH}
          />
        </View>
        <Pressable
          onPress={send}
          disabled={!content.trim() || sending}
          style={[
            styles.sendBtn,
            { backgroundColor: colors.primary, opacity: content.trim() ? 1 : 0.45 },
          ]}
        >
          <Ionicons name="arrow-up" size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  statusText: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  memoList: { padding: 20, paddingBottom: 16 },
  memoRow: { flexDirection: 'row', marginBottom: 16, maxWidth: '84%' },
  memoRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  memoRowThem: { alignSelf: 'flex-start' },
  memoAvatar: { marginRight: 10 },
  memoContentWrap: { flexShrink: 1 },
  senderName: { fontSize: 12, fontWeight: '600', marginBottom: 4, marginLeft: 4 },
  bubble: { paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20 },
  memoText: { fontSize: 15, lineHeight: 21 },
  reactionBar: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 6,
    gap: 6,
    alignSelf: 'flex-start',
  },
  reactionOption: { paddingHorizontal: 4 },
  bubbleFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  memoTime: { fontSize: 11, fontWeight: '500' },
  reactionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  reactionEmoji: { fontSize: 12 },
  reactionCount: { fontSize: 11, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inputContainer: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginRight: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  input: { fontSize: 15, maxHeight: 100, paddingVertical: 10 },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
