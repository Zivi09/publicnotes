import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable, Modal, Dimensions } from 'react-native';
import { Ionicons, MaterialCommunityIcons, Feather, FontAwesome5 } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Avatar, Button } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { useNotesStore } from '../stores/notesStore';
import { useShoppingStore } from '../stores/shoppingStore';
import { useUploadsStore } from '../stores/uploadsStore';
import { useMemosStore } from '../stores/memosStore';

const { width } = Dimensions.get('window');

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning,';
  if (h < 18) return 'Good afternoon,';
  return 'Good evening,';
}

export function HomeScreen({ navigation }: any) {
  const { colors, theme, toggleTheme } = useTheme();
  const { user, space, mySpaces, activeSpaceId, setActiveSpace, refreshAuth } = useAuthStore();
  const { todos, fetchTodos } = useTodosStore();
  const { notes, fetchNotes } = useNotesStore();
  const { items: shoppingItems, fetchItems: fetchShopping } = useShoppingStore();
  const { uploads, fetchUploads } = useUploadsStore();
  const { memos, fetchMemos } = useMemosStore();
  
  const [refreshing, setRefreshing] = React.useState(false);
  const [pickerVisible, setPickerVisible] = React.useState(false);

  useEffect(() => {
    onRefresh();
  }, [activeSpaceId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchTodos(activeSpaceId as any),
        fetchNotes(activeSpaceId as any),
        fetchShopping(activeSpaceId as any),
        fetchUploads(activeSpaceId as any),
        fetchMemos(activeSpaceId as any),
        refreshAuth(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [activeSpaceId]);

  const urgentTodos = todos.filter(t => !t.completed && t.priority === 'High').slice(0, 2);
  const pendingTodosCount = todos.filter(t => !t.completed).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greetingSub, { color: colors.textSecondary }]}>{getGreeting()}</Text>
            <View style={styles.welcomeRow}>
              <Text style={[styles.greeting, { color: colors.text }]}>{user?.name?.split(' ')[0] ?? 'Alex'}</Text>
              <Text style={styles.wave}>👋</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable 
              onPress={() => setPickerVisible(true)} 
              style={[styles.spaceBadge, { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}
            >
              <Text style={styles.spaceIcon}>👨‍❤️‍👨</Text>
              <Text style={[styles.spaceName, { color: colors.text }]}>{space?.name ?? 'Alex & Jamie'}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </Pressable>
            <Pressable style={[styles.notifBtn, { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}>
              <Ionicons name="notifications-outline" size={22} color={colors.text} />
              <View style={[styles.notifBadge, { backgroundColor: colors.primary }]} />
            </Pressable>
          </View>
        </View>

        {/* Sync Status Banner */}
        <View style={[styles.syncBanner, { backgroundColor: theme === 'dark' ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5', borderColor: 'rgba(16, 185, 129, 0.2)' }]}>
          <View style={styles.syncLeft}>
            <Ionicons name="sync-outline" size={18} color="#10B981" style={styles.syncIcon} />
            <Text style={[styles.syncText, { color: '#10B981' }]}>Real-time sync active • Last updated just now</Text>
          </View>
          <View style={[styles.syncDot, { backgroundColor: '#10B981' }]} />
        </View>

        {/* Quick Access Grid */}
        <View style={styles.quickGrid}>
          <QuickItem 
             icon={<Ionicons name="document-text-outline" size={24} color="#7C4DFF" />}
             label="Notes" 
             onPress={() => navigation.navigate('Notes')}
             theme={theme}
          />
          <QuickItem 
             icon={<Ionicons name="checkbox-outline" size={24} color="#10B981" />}
             label="ToDo" 
             onPress={() => navigation.navigate('ToDo')}
             theme={theme}
          />
          <QuickItem 
             icon={<Ionicons name="chatbubble-outline" size={24} color="#F59E0B" />}
             label="Memos" 
             onPress={() => navigation.navigate('Memos')}
             theme={theme}
          />
          <QuickItem 
             icon={<Ionicons name="image-outline" size={24} color="#E91E8C" />}
             label="Gallery" 
             onPress={() => navigation.navigate('Gallery')}
             theme={theme}
          />
        </View>

        {/* Urgent Section */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Urgent</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('ToDo')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </Pressable>
        </View>

        <View style={styles.urgentList}>
          {urgentTodos.length > 0 ? (
            urgentTodos.map((t) => (
              <Pressable key={t.id} style={[styles.urgentCard, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
                <View style={styles.urgentLeft}>
                  <View style={[styles.statusDot, { backgroundColor: colors.error }]} />
                  <Text style={[styles.urgentText, { color: colors.text }]} numberOfLines={1}>{t.title}</Text>
                </View>
                <Text style={[styles.urgentDate, { color: colors.error }]}>02-28</Text>
              </Pressable>
            ))
          ) : (
             <Pressable style={[styles.urgentCard, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
                <View style={styles.urgentLeft}>
                  <View style={[styles.statusDot, { backgroundColor: colors.error }]} />
                  <Text style={[styles.urgentText, { color: colors.text }]}>Book anniversary restaurant</Text>
                </View>
                <Text style={[styles.urgentDate, { color: colors.error }]}>02-28</Text>
              </Pressable>
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatBox icon={<Ionicons name="document-text" size={20} color="#7C4DFF" />} value={notes.length} label="Notes" theme={theme} />
          <StatBox icon={<Ionicons name="checkbox" size={20} color="#F59E0B" />} value={pendingTodosCount} label="Pending" theme={theme} />
          <StatBox icon={<Ionicons name="cart" size={20} color="#10B981" />} value={shoppingItems.length} label="Shopping" theme={theme} />
        </View>

        {/* Recent Memos */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="chatbubbles-outline" size={20} color="#F59E0B" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Memos</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Memos')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </Pressable>
        </View>

        <View style={styles.memoList}>
          <MemoItem 
            user={{ name: 'Jamie', initials: 'JM' }}
            time="09:15 AM"
            content="Just booked the tickets! 🎉 Can't wait for our trip!"
            theme={theme}
            colors={colors}
          />
          <MemoItem 
            user={{ name: 'Alex', initials: 'AJ' }}
            time="10:30 AM"
            content="Don't forget we have dinner with my parents on Sun..."
            theme={theme}
            colors={colors}
          />
        </View>
      </ScrollView>

      {/* Space Picker Modal */}
      <Modal visible={pickerVisible} transparent animationType="fade">
        <View style={styles.modalWrapper}>
          <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={() => setPickerVisible(false)} />
          <View style={[styles.pickerCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Switch Space</Text>
            <Pressable
              onPress={() => { setActiveSpace(null); setPickerVisible(false); }}
              style={[styles.pickerItem, !activeSpaceId && { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}
            >
              <Text style={{ color: colors.text }}>👤 Personal Space</Text>
            </Pressable>
            {mySpaces.map(s => (
              <Pressable
                key={s.id}
                onPress={() => { setActiveSpace(s.id); setPickerVisible(false); }}
                style={[styles.pickerItem, activeSpaceId === s.id && { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}
              >
                <Text style={{ color: colors.text }}>🏠 {s.name}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => { setPickerVisible(false); navigation.navigate('YourSpaces'); }} style={styles.pickerItem}>
              <Text style={{ color: colors.primary }}>+ Create or Join Space</Text>
            </Pressable>
            <Button title="Close" onPress={() => setPickerVisible(false)} style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function QuickItem({ icon, label, onPress, theme }: any) {
  return (
    <Pressable onPress={onPress} style={[styles.quickItem, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
      <View style={[styles.quickIconBox, { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}>
        {icon}
      </View>
      <Text style={[styles.quickLabel, { color: theme === 'dark' ? '#FFFFFF' : '#4B5563' }]}>{label}</Text>
    </Pressable>
  );
}

function StatBox({ icon, value, label, theme }: any) {
  return (
    <View style={[styles.statBox, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
      <View style={styles.statIcon}>{icon}</View>
      <Text style={[styles.statValue, { color: theme === 'dark' ? '#FFFFFF' : '#1F2937' }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }]}>{label}</Text>
    </View>
  );
}

function MemoItem({ user, time, content, theme, colors }: any) {
  return (
    <View style={[styles.memoItem, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
      <View style={styles.memoHeader}>
        <View style={styles.memoUser}>
          <View style={[styles.memoAvatar, { backgroundColor: user.name === 'Jamie' ? '#E91E8C' : '#9333EA' }]}>
            <Text style={styles.memoInitials}>{user.initials}</Text>
          </View>
          <Text style={[styles.memoName, { color: colors.text }]}>{user.name}</Text>
        </View>
        <Text style={[styles.memoTime, { color: colors.textSecondary }]}>{time}</Text>
      </View>
      <Text style={[styles.memoContent, { color: colors.text }]} numberOfLines={2}>{content}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 100 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  greetingSub: { fontSize: 13, fontWeight: '500' },
  welcomeRow: { flexDirection: 'row', alignItems: 'center', marginTop: -2 },
  greeting: { fontSize: 28, fontWeight: '800' },
  wave: { fontSize: 20, marginLeft: 6, marginTop: 4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  spaceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  spaceName: { fontSize: 13, fontWeight: '700' },
  spaceIcon: { fontSize: 14 },
  notifBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  notifBadge: { width: 10, height: 10, borderRadius: 5, position: 'absolute', top: 12, right: 12, borderWidth: 2, borderColor: '#fff' },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  syncLeft: { flexDirection: 'row', alignItems: 'center' },
  syncIcon: { marginRight: 8 },
  syncText: { fontSize: 13, fontWeight: '600' },
  syncDot: { width: 8, height: 8, borderRadius: 4 },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 32 },
  quickItem: { 
    width: (width - 40 - 36) / 4, 
    aspectRatio: 0.8, 
    borderRadius: 20, 
    padding: 10, 
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  quickIconBox: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  quickLabel: { fontSize: 13, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  seeAll: { fontSize: 14, fontWeight: '700' },
  urgentList: { gap: 12, marginBottom: 32 },
  urgentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  urgentLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  urgentText: { fontSize: 15, fontWeight: '600' },
  urgentDate: { fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statIcon: { marginBottom: 10 },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 12, fontWeight: '700' },
  memoList: { gap: 12 },
  memoItem: {
    padding: 18,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  memoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  memoUser: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memoAvatar: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  memoInitials: { color: '#fff', fontSize: 12, fontWeight: '800' },
  memoName: { fontSize: 14, fontWeight: '700' },
  memoTime: { fontSize: 12, fontWeight: '500' },
  memoContent: { fontSize: 14, lineHeight: 20, opacity: 0.9 },
  modalWrapper: { flex: 1, paddingTop: 100, paddingHorizontal: 20 },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.5)' },
  pickerCard: {
    padding: 24,
    borderRadius: 28,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  pickerTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  pickerItem: { padding: 16, borderRadius: 16, marginBottom: 8 },
});
