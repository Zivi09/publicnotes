import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card, Avatar, Badge, FAB, Button, EmptyState } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { useNotesStore } from '../stores/notesStore';
import { useShoppingStore } from '../stores/shoppingStore';
import { useUploadsStore } from '../stores/uploadsStore';
import { useMemosStore } from '../stores/memosStore';
import { useWishlistStore } from '../stores/wishlistStore';

export function HomeScreen({ navigation }: any) {
  const { colors, toggleTheme } = useTheme();
  const { user, space, mySpaces, activeSpaceId, setActiveSpace, refreshAuth } = useAuthStore();
  const { todos, fetchTodos, subscribe: subTodos } = useTodosStore();
  const { notes, fetchNotes } = useNotesStore();
  const { items: shoppingItems, fetchItems: fetchShopping } = useShoppingStore();
  const { uploads, fetchUploads } = useUploadsStore();
  const { items: wishlistItems, fetchItems: fetchWishlist } = useWishlistStore();
  const { memos, fetchMemos } = useMemosStore();
  const [refreshing, setRefreshing] = React.useState(false);
  const [pickerVisible, setPickerVisible] = React.useState(false);

  useEffect(() => {
    fetchTodos(activeSpaceId as any);
    fetchNotes(activeSpaceId as any);
    fetchShopping(activeSpaceId as any);
    fetchUploads(activeSpaceId as any);
    fetchMemos(activeSpaceId as any);
    fetchWishlist(activeSpaceId as any);
  }, [activeSpaceId]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchTodos(activeSpaceId as any),
      fetchNotes(activeSpaceId as any),
      fetchShopping(activeSpaceId as any),
      fetchUploads(activeSpaceId as any),
      fetchMemos(activeSpaceId as any),
      fetchWishlist(activeSpaceId as any),
      refreshAuth(),
    ]);
    setRefreshing(false);
  }, [activeSpaceId]);

  const urgentCount = todos.filter((t) => !t.completed && t.dueDate && new Date(t.dueDate) <= new Date()).length;
  const activeTodos = todos.filter((t) => !t.completed);
  const recentUploads = uploads.slice(0, 3);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        <View style={styles.header}>
          <Pressable onPress={() => setPickerVisible(true)} style={styles.contextPicker}>
            <Text style={[styles.greeting, { color: colors.text }]}>
              {space?.name ?? 'Personal Space'} ▾
            </Text>
            <View style={styles.membersHeader}>
              {!activeSpaceId ? (
                <Text style={[styles.partnerStatus, { color: colors.textSecondary }]}>Private to you</Text>
              ) : (
                <>
                  {(space?.expand?.members || []).slice(0, 4).map((member: any) => (
                    <View key={member.id} style={styles.memberIndicator}>
                      <Avatar user={member} size={24} showBorder={false} />
                    </View>
                  ))}
                  {(space?.expand?.members?.length || 0) > 4 &&
                    <Text style={[styles.partnerStatus, { color: colors.textSecondary }]}>+{(space?.expand?.members?.length || 0) - 4} more</Text>
                  }
                </>
              )}
            </View>
          </Pressable>
          <Pressable onPress={toggleTheme} style={styles.themeBtn}>
            <Text style={styles.themeIcon}>🌙</Text>
          </Pressable>
        </View>

        {pickerVisible && (
          <View style={[styles.pickerOverlay, { backgroundColor: colors.surface }]}>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Switch Space</Text>
            <Pressable
              onPress={() => { setActiveSpace(null); setPickerVisible(false); }}
              style={[styles.pickerItem, !activeSpaceId && { backgroundColor: colors.primaryLight }]}
            >
              <Text style={{ color: colors.text }}>👤 Personal Space</Text>
            </Pressable>
            {mySpaces.map(s => (
              <Pressable
                key={s.id}
                onPress={() => { setActiveSpace(s.id); setPickerVisible(false); }}
                style={[styles.pickerItem, activeSpaceId === s.id && { backgroundColor: colors.primaryLight }]}
              >
                <Text style={{ color: colors.text }}>🏠 {s.name}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => { setPickerVisible(false); navigation.navigate('Pairing'); }} style={styles.pickerItem}>
              <Text style={{ color: colors.primary }}>+ Create or Join Space</Text>
            </Pressable>
            <Button title="Close" onPress={() => setPickerVisible(false)} variant="outline" style={{ marginTop: 8 }} />
          </View>
        )}

        <View style={styles.cards}>
          <Card onPress={() => navigation.navigate('ToDo')} style={styles.summaryCard}>
            <View style={styles.cardRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Urgent To-Dos</Text>
              <Badge count={urgentCount} variant="error" />
            </View>
            <Text style={[styles.cardSub, { color: colors.textSecondary }]}>{activeTodos.length} active</Text>
          </Card>
          <Card onPress={() => navigation.navigate('Memos')} style={styles.summaryCard}>
            <View style={styles.cardRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Unread Memos</Text>
              <Badge count={memos.length} />
            </View>
          </Card>
          <Card onPress={() => navigation.navigate('Shopping')} style={styles.summaryCard}>
            <View style={styles.cardRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Shopping List</Text>
              <Badge count={shoppingItems.filter((i) => !i.checked).length} />
            </View>
          </Card>
          <Card onPress={() => navigation.navigate('Gallery')} style={styles.summaryCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Uploads</Text>
            <View style={styles.avatarRow}>
              {recentUploads.length ? (
                recentUploads.map((u) => (
                  <Avatar key={u.id} user={u.expand?.authorId ?? null} size={28} showBorder={false} />
                ))
              ) : (
                <Text style={[styles.cardSub, { color: colors.textSecondary }]}>No uploads yet</Text>
              )}
            </View>
          </Card>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activity</Text>
        {activeTodos.length === 0 && memos.length === 0 ? (
          <Card>
            <Text style={[styles.empty, { color: colors.textSecondary }]}>No recent activity. Add a task or memo!</Text>
          </Card>
        ) : (
          [...todos.slice(0, 3).map((t) => ({ ...t, _type: 'todo' })), ...memos.slice(-2).reverse().map((m) => ({ ...m, _type: 'memo' }))]
            .sort((a, b) => new Date((b as any).created || (b as any).updated).getTime() - new Date((a as any).created || (a as any).updated).getTime())
            .slice(0, 5)
            .map((item: any) => (
              <Card key={item.id} style={styles.activityCard}>
                <View style={styles.activityRow}>
                  <Avatar user={item.expand?.authorId ?? user} size={32} />
                  <View style={styles.activityText}>
                    <Text style={[styles.activityBody, { color: colors.text }]}>
                      {item.title ?? (item.content?.slice(0, 50) ?? '')}
                    </Text>
                    <Text style={[styles.activityTime, { color: colors.textSecondary }]}>
                      {formatTime(item.updated ?? item.created)}
                    </Text>
                  </View>
                </View>
              </Card>
            ))
        )}
      </ScrollView>
      <FAB onPress={() => navigation.navigate('ToDo', { openAdd: true })} icon="➕" />
    </View>
  );
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = (now.getTime() - d.getTime()) / 60000;
  if (diff < 1) return 'Just now';
  if (diff < 60) return `${Math.floor(diff)} min ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)} hr ago`;
  return d.toLocaleDateString();
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  greeting: { fontSize: 22, fontWeight: '700' },
  membersHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  memberIndicator: { marginRight: -8 },
  partnerStatus: { fontSize: 13, marginLeft: 12 },
  themeBtn: { padding: 8 },
  themeIcon: { fontSize: 24 },
  cards: { gap: 12, marginBottom: 24 },
  summaryCard: { marginBottom: 0 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  cardSub: { fontSize: 14 },
  avatarRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  activityCard: { marginBottom: 8 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  activityText: { flex: 1 },
  activityBody: { fontSize: 14 },
  activityTime: { fontSize: 12, marginTop: 2 },
  empty: { fontSize: 14 },
  contextPicker: { flex: 1 },
  pickerOverlay: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    zIndex: 100,
    padding: 16,
    borderRadius: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  pickerTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  pickerItem: { padding: 12, borderRadius: 8, marginBottom: 4 },
});
