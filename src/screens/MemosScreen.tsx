import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Avatar, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useMemosStore } from '../stores/memosStore';
import { MEMO_MAX_LENGTH } from '../config/constants';
import type { Memo } from '../types';

const { width } = Dimensions.get('window');

export function MemosScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const { user, activeSpaceId, space } = useAuthStore();
  const { memos, fetchMemos, addMemo, subscribe } = useMemosStore();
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
    try {
      await addMemo({ spaceId: activeSpaceId ?? "", content: text.slice(0, MEMO_MAX_LENGTH), authorId: user.id });
      setContent('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to send memo');
    } finally {
      setSending(false);
    }
  };

  const renderMemo = ({ item }: { item: Memo }) => {
    const isMe = item.authorId === user?.id;
    const author = item.expand?.authorId;
    const isDark = theme === 'dark';

    return (
      <View style={[styles.memoRow, isMe ? styles.memoRowMe : styles.memoRowThem]}>
        {!isMe && (
          <Avatar user={author} size={32} style={styles.memoAvatar} />
        )}
        <View style={styles.memoContentWrap}>
          {!isMe && <Text style={[styles.senderName, { color: colors.textSecondary }]}>{author?.name?.split(' ')[0] ?? 'Partner'}</Text>}
          <View style={[
            styles.bubble, 
            isMe ? styles.bubbleMe : (isDark ? styles.bubbleThemDark : styles.bubbleThemLight)
          ]}>
            <Text style={[styles.memoText, { color: isMe ? '#FFFFFF' : colors.text }]}>{item.content}</Text>
          </View>
          
          <View style={[styles.bubbleFooter, isMe && { alignSelf: 'flex-end' }]}>
            {isMe && <View style={styles.reactionBadge}><Text style={styles.reactionEmoji}>👍</Text><Text style={styles.reactionCount}>1</Text></View>}
            {!isMe && item.id.endsWith('1') && <View style={styles.reactionBadge}><Text style={styles.reactionEmoji}>❤️</Text><Text style={styles.reactionCount}>2</Text></View>}
            <Text style={[styles.memoTime, { color: colors.textSecondary }]}>{formatTime(item.created)}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Memos</Text>
          <View style={styles.statusRow}>
             <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
             <Text style={[styles.statusText, { color: colors.textSecondary }]}>{memos.length} messages</Text>
          </View>
        </View>
        <View style={styles.avatars}>
          {(space?.expand?.members || []).slice(0, 3).map((m: any, i: number) => (
             <Avatar key={m.id} user={m} size={28} style={[styles.stackedAvatar, { marginLeft: i === 0 ? 0 : -10, borderColor: colors.background, borderWidth: 2 }]} />
          ))}
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={memos}
        keyExtractor={(item) => item.id}
        renderItem={renderMemo}
        contentContainerStyle={styles.memoList}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        showsVerticalScrollIndicator={false}
      />

      {/* Input Bar */}
      <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: isDark ? 'rgba(255,255,255,0.05)' : '#F3F4F6' }]}>
        <View style={[styles.inputContainer, { backgroundColor: theme === 'dark' ? '#242031' : '#F9FAFB' }]}>
          <Pressable style={styles.iconBtn}>
            <Feather name="paperclip" size={20} color={colors.textSecondary} />
          </Pressable>
          <TextInput
            placeholder="Write a memo..."
            value={content}
            onChangeText={setContent}
            style={[styles.input, { color: colors.text }]}
            placeholderTextColor={colors.textSecondary}
            multiline
          />
          <Pressable style={styles.iconBtn}>
            <Feather name="smile" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <Pressable 
          onPress={send} 
          disabled={!content.trim() || sending} 
          style={[styles.sendBtn, { backgroundColor: colors.primary, opacity: content.trim() ? 1 : 0.6 }]}
        >
          <Ionicons name="send" size={20} color="#fff" />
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
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  headerTitle: { fontSize: 32, fontWeight: '800' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontSize: 13, fontWeight: '600' },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  stackedAvatar: {},
  memoList: { padding: 24, paddingBottom: 40 },
  memoRow: { flexDirection: 'row', marginBottom: 24, maxWidth: '85%' },
  memoRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  memoRowThem: { alignSelf: 'flex-start' },
  memoAvatar: { marginRight: 12 },
  memoContentWrap: { flexShrink: 1 },
  senderName: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginLeft: 4 },
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24 },
  bubbleMe: { backgroundColor: '#9333EA', borderBottomRightRadius: 4 },
  bubbleThemLight: { backgroundColor: '#F9FAFB', borderBottomLeftRadius: 4 },
  bubbleThemDark: { backgroundColor: '#242031', borderBottomLeftRadius: 4 },
  memoText: { fontSize: 16, lineHeight: 22 },
  bubbleFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  memoTime: { fontSize: 11, fontWeight: '600', opacity: 0.6 },
  reactionBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F3F4F6', 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 12,
    gap: 4 
  },
  reactionEmoji: { fontSize: 12 },
  reactionCount: { fontSize: 10, fontWeight: '800', color: '#6B7280' },
  footer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 12,
    marginRight: 10,
    minHeight: 48,
  },
  input: { 
    flex: 1, 
    paddingHorizontal: 12, 
    fontSize: 16, 
    maxHeight: 100,
    paddingVertical: 8 
  },
  iconBtn: { padding: 8 },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
});
