import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RNDatePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Input, Button, LoadingSpinner, EmptyState, GlassSurface } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { PRIORITIES } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { Todo } from '../types';

type FilterType = 'All' | 'Mine' | 'High' | 'Completed';

function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime24(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ToDoScreen({ route }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { user, activeSpaceId } = useAuthStore();
  const { todos, loading, fetchTodos, addTodo, updateTodo, deleteTodo, subscribe } =
    useTodosStore();

  const [filter, setFilter] = useState<FilterType>('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTodos(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    if (route.params?.openAdd) {
      openCreateModal();
    }
  }, [route.params?.openAdd]);

  const openCreateModal = () => {
    setEditingTodo(null);
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setDueDate('');
    setDueTime('');
    setShowDatePicker(false);
    setShowTimePicker(false);
    setModalVisible(true);
  };

  const openEditModal = (t: Todo) => {
    setEditingTodo(t);
    setTitle(t.title);
    setDescription(t.description || '');
    setPriority(t.priority || 'Medium');
    setDueDate(t.dueDate || '');
    setDueTime(t.dueTime || '');
    setShowDatePicker(false);
    setShowTimePicker(false);
    setModalVisible(true);
  };

  const currentUserId = user?.id || LOCAL_GUEST_ID;

  const filteredTodos = todos.filter((t) => {
    if (filter === 'Completed') return t.completed;
    if (t.completed) return false;
    if (filter === 'Mine') return t.authorId === currentUserId;
    if (filter === 'High') return t.priority === 'High';
    return true;
  });

  const completedTodos = todos.filter((t) => t.completed);
  const totalTasks = todos.length;
  const doneTasks = completedTodos.length;
  const progress = totalTasks > 0 ? doneTasks / totalTasks : 0;

  const toggleComplete = async (t: Todo) => {
    await updateTodo(t.id, {
      completed: !t.completed,
      completedBy: !t.completed ? currentUserId : null,
      completedAt: !t.completed ? new Date().toISOString() : null,
    });
  };

  const saveTask = async () => {
    if (!title.trim()) {
      Alert.alert('Title needed', 'Please enter what needs to be reminded.');
      return;
    }
    setSaving(true);
    try {
      if (editingTodo) {
        await updateTodo(editingTodo.id, {
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          dueDate: dueDate.trim() || undefined,
          dueTime: dueTime.trim() || undefined,
          reminderTime: dueTime.trim() || undefined,
        });
      } else {
        await addTodo({
          spaceId: activeSpaceId ?? null,
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          dueDate: dueDate.trim() || undefined,
          dueTime: dueTime.trim() || undefined,
          reminderTime: dueTime.trim() || undefined,
          completed: false,
          authorId: currentUserId,
        });
      }
      setModalVisible(false);
    } finally {
      setSaving(false);
    }
  };

  const onDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selected) setDueDate(formatIsoDate(selected));
  };

  const onTimeChange = (_event: DateTimePickerEvent, selected?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selected) setDueTime(formatTime24(selected));
  };

  const setQuickDate = (daysFromNow: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    setDueDate(formatIsoDate(d));
  };

  const renderTask = (item: Todo) => {
    const authorName =
      item.author?.name?.split(' ')[0] ||
      (item.authorId === currentUserId ? user?.name?.split(' ')[0] || 'You' : 'Member');

    return (
      <View
        key={item.id}
        style={[
          styles.taskCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.taskRow}>
          <Pressable
            onPress={() => toggleComplete(item)}
            style={[
              styles.circle,
              { borderColor: item.completed ? colors.sage : colors.textSecondary },
            ]}
            hitSlop={8}
          >
            {item.completed && (
              <Ionicons name="checkmark-circle" size={26} color={colors.sage} />
            )}
          </Pressable>

          <Pressable onPress={() => openEditModal(item)} style={styles.taskContent}>
            <Text
              style={[
                styles.taskTitle,
                { color: colors.text },
                item.completed && { textDecorationLine: 'line-through', opacity: 0.55 },
              ]}
            >
              {item.title}
            </Text>
            {item.description ? (
              <Text style={[styles.taskDesc, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.description}
              </Text>
            ) : null}
            <View style={styles.taskMeta}>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>{authorName}</Text>
              {item.dueDate ? (
                <View style={styles.metaRow}>
                  <Feather name="bell" size={11} color={colors.primary} style={styles.metaIcon} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {item.dueDate}
                    {item.dueTime ? ` · ${item.dueTime}` : ''}
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>

          {item.priority === 'High' && !item.completed && (
            <View style={[styles.highBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.highBadgeText, { color: colors.primary }]}>High</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (loading && todos.length === 0) return <LoadingSpinner />;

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
          <Text style={[styles.headerTitle, { color: colors.text }]}>Reminders</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            {doneTasks}/{totalTasks} done
          </Text>
        </View>

        <GlassSurface borderRadius={20} style={styles.progressCard} contentStyle={styles.progressInner}>
          <View style={styles.progressTop}>
            <Text style={[styles.progressText, { color: colors.text }]}>
              {totalTasks === 0
                ? 'Ready when you are'
                : `${totalTasks - doneTasks} remaining`}
            </Text>
            <Text style={[styles.progressPercent, { color: colors.sage }]}>
              {Math.round(progress * 100)}%
            </Text>
          </View>
          <View style={[styles.progressBarBg, { backgroundColor: colors.surfaceVariant }]}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${progress * 100}%`, backgroundColor: colors.sage },
              ]}
            />
          </View>
        </GlassSurface>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
          {(['All', 'Mine', 'High', 'Completed'] as FilterType[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: filter === f ? colors.primary : colors.surface,
                  borderColor: filter === f ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: filter === f ? '#fff' : colors.textSecondary },
                ]}
              >
                {f}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {filteredTodos.length === 0 && (filter !== 'All' || completedTodos.length === 0) ? (
          <EmptyState
            emoji="🌿"
            title="No reminders here"
            subtitle="Add a task or reminder with an optional date and time."
            actionLabel="Add Reminder"
            onAction={openCreateModal}
          />
        ) : (
          <View style={styles.taskList}>{filteredTodos.map(renderTask)}</View>
        )}

        {completedTodos.length > 0 && filter === 'All' && (
          <View style={styles.completedSection}>
            <Text style={[styles.completedTitle, { color: colors.textSecondary }]}>
              COMPLETED ({doneTasks})
            </Text>
            <View style={styles.taskList}>{completedTodos.map(renderTask)}</View>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />
          <View
            style={[
              styles.modal,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeaderRow}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingTodo ? 'Edit Reminder' : 'New Reminder'}
              </Text>
              {editingTodo && (
                <Pressable
                  onPress={() => {
                    Alert.alert('Delete reminder', 'Remove this reminder?', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: async () => {
                          await deleteTodo(editingTodo.id);
                          setModalVisible(false);
                        },
                      },
                    ]);
                  }}
                >
                  <Text style={{ color: colors.error, fontWeight: '700' }}>Delete</Text>
                </Pressable>
              )}
            </View>

            <Input value={title} onChangeText={setTitle} placeholder="What needs to be done?" />
            <Input
              value={description}
              onChangeText={setDescription}
              placeholder="Notes (optional)"
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>PRIORITY</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPriority(p)}
                  style={[
                    styles.priorityBtn,
                    {
                      backgroundColor:
                        priority === p ? colors.primary : colors.surfaceVariant,
                    },
                  ]}
                >
                  <Text style={{ color: priority === p ? '#fff' : colors.text, fontWeight: '700' }}>
                    {p}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              REMINDER DATE & TIME
            </Text>
            <View style={styles.quickDateRow}>
              <Pressable
                onPress={() => setQuickDate(0)}
                style={[styles.quickDateChip, { backgroundColor: colors.surfaceVariant }]}
              >
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>Today</Text>
              </Pressable>
              <Pressable
                onPress={() => setQuickDate(1)}
                style={[styles.quickDateChip, { backgroundColor: colors.surfaceVariant }]}
              >
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>
                  Tomorrow
                </Text>
              </Pressable>
              {Platform.OS !== 'web' && (
                <>
                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    style={[styles.quickDateChip, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                      {dueDate || 'Pick Date'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setShowTimePicker(true)}
                    style={[styles.quickDateChip, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                      {dueTime || 'Pick Time'}
                    </Text>
                  </Pressable>
                </>
              )}
              {(dueDate || dueTime) && (
                <Pressable
                  onPress={() => {
                    setDueDate('');
                    setDueTime('');
                  }}
                  style={[styles.quickDateChip, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Text style={{ color: colors.error, fontWeight: '600', fontSize: 12 }}>Clear</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.dateInputRow}>
              <View style={{ flex: 1 }}>
                <Input value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" />
              </View>
              <View style={{ width: 10 }} />
              <View style={{ flex: 1 }}>
                <Input value={dueTime} onChangeText={setDueTime} placeholder="HH:MM (24h)" />
              </View>
            </View>

            {showDatePicker && Platform.OS !== 'web' && (
              <RNDatePicker
                value={dueDate ? new Date(dueDate) : new Date()}
                mode="date"
                display="default"
                onChange={onDateChange}
              />
            )}

            {showTimePicker && Platform.OS !== 'web' && (
              <RNDatePicker
                value={new Date()}
                mode="time"
                display="default"
                onChange={onTimeChange}
              />
            )}

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setModalVisible(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button
                title={saving ? 'Saving...' : 'Save'}
                onPress={saveTask}
                disabled={saving}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  headerSub: { fontSize: 13, fontWeight: '600' },
  progressCard: { marginBottom: 16 },
  progressInner: { padding: 16 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressText: { fontSize: 14, fontWeight: '600' },
  progressPercent: { fontSize: 14, fontWeight: '700' },
  progressBarBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 3 },
  filterBar: { flexDirection: 'row', marginBottom: 18 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    marginRight: 8,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  taskList: { gap: 10 },
  taskCard: { padding: 14, borderRadius: 18, borderWidth: 1 },
  taskRow: { flexDirection: 'row', alignItems: 'center' },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  taskContent: { flex: 1 },
  taskTitle: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  taskDesc: { fontSize: 13, marginBottom: 4 },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaIcon: { marginRight: 4 },
  metaText: { fontSize: 12, fontWeight: '500' },
  highBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  highBadgeText: { fontSize: 11, fontWeight: '700' },
  completedSection: { marginTop: 26 },
  completedTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20,18,16,0.42)', justifyContent: 'flex-end' },
  modal: { paddingHorizontal: 20, paddingTop: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(120,113,108,0.35)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  fieldLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  priorityRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  priorityBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  quickDateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  quickDateChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  dateInputRow: { flexDirection: 'row' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
