import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, Alert, Platform, Dimensions } from 'react-native';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Avatar, Input, Button, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { PRIORITIES } from '../config/constants';
import RNDatePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import type { Todo } from '../types';

const { width } = Dimensions.get('window');

type FilterType = 'All' | 'Mine' | 'High' | 'Completed';

export function ToDoScreen({ navigation, route }: any) {
  const { colors, theme } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { todos, loading, fetchTodos, addTodo, updateTodo, subscribe } = useTodosStore();
  
  const [filter, setFilter] = useState<FilterType>('All');
  const [modalVisible, setModalVisible] = useState(!!route.params?.openAdd);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTodos(activeSpaceId as any);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId as any, () => { });
  }, [activeSpaceId]);

  const filteredTodos = todos.filter(t => {
    if (filter === 'Completed') return t.completed;
    if (t.completed && filter !== 'All') return false; 
    if (filter === 'Mine') return t.authorId === user?.id;
    if (filter === 'High') return t.priority === 'High';
    return !t.completed;
  });

  const completedTodos = todos.filter(t => t.completed);
  const totalTasks = todos.length;
  const doneTasks = completedTodos.length;
  const progress = totalTasks > 0 ? (doneTasks / totalTasks) : 0;

  const toggleComplete = async (t: Todo) => {
    await updateTodo(t.id, {
      completed: !t.completed,
      completedBy: !t.completed ? user?.id : undefined,
      completedAt: !t.completed ? new Date().toISOString() : undefined,
    });
  };

  const saveTask = async () => {
    if (!title.trim() || !user) return;
    setSaving(true);
    try {
      await addTodo({
        spaceId: activeSpaceId ?? "",
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate || undefined,
        dueTime: dueTime || undefined,
        completed: false,
        authorId: user.id,
      });
      setModalVisible(false);
      setTitle('');
    } finally {
      setSaving(false);
    }
  };

  const renderTask = (item: Todo) => {
    const isDark = theme === 'dark';
    const author = item.expand?.authorId ?? user;
    
    return (
      <Pressable 
        key={item.id} 
        onPress={() => toggleComplete(item)}
        style={[styles.taskCard, { backgroundColor: isDark ? '#242031' : '#FFFFFF' }]}
      >
        <View style={styles.taskRow}>
          <View style={[styles.circle, { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#D1D5DB' }]}>
            {item.completed && <Ionicons name="checkmark-circle" size={26} color="#10B981" style={styles.checkedIcon} />}
          </View>
          <View style={styles.taskContent}>
            <Text style={[styles.taskTitle, { color: colors.text }]}>{item.title}</Text>
            <View style={styles.taskMeta}>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>@{author?.name?.split(' ')[0] ?? 'User'}</Text>
              {item.dueDate && (
                <View style={styles.metaRow}>
                  <Feather name="calendar" size={12} color={colors.textSecondary} style={styles.metaIcon} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>{item.dueDate.slice(5)}</Text>
                </View>
              )}
            </View>
          </View>
          {item.priority === 'High' && !item.completed && (
            <View style={styles.highBadge}>
              <Text style={styles.highBadgeText}>High</Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  if (loading && todos.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>To-Do</Text>
        <Pressable onPress={() => setModalVisible(true)} style={styles.addBtn}>
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Progress Card */}
        <View style={[styles.progressCard, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
          <View style={styles.progressTop}>
            <Text style={[styles.progressText, { color: colors.text }]}>{doneTasks}/{totalTasks} tasks done</Text>
            <Text style={[styles.progressPercent, { color: '#10B981' }]}>{Math.round(progress * 100)}%</Text>
          </View>
          <View style={[styles.progressBarBg, { backgroundColor: theme === 'dark' ? '#2D293B' : '#F3F4F6' }]}>
            <View style={[styles.progressBarFill, { width: `${progress * 100}%`, backgroundColor: '#10B981' }]} />
          </View>
        </View>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
          {(['All', 'Mine', 'High', 'Completed'] as FilterType[]).map((f) => (
            <Pressable 
              key={f} 
              onPress={() => setFilter(f)}
              style={[
                styles.chip, 
                { backgroundColor: theme === 'dark' ? '#242031' : '#E5E7EB' },
                filter === f && { backgroundColor: '#10B981' }
              ]}
            >
              <Text style={[styles.chipText, { color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }, filter === f && { color: '#FFF' }]}>{f}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Task List */}
        <View style={styles.taskList}>
          {filteredTodos.map(renderTask)}
        </View>

        {/* Completed Section */}
        {completedTodos.length > 0 && filter === 'All' && (
          <View style={styles.completedSection}>
            <View style={styles.completedHeader}>
              <Ionicons name="checkmark-done" size={16} color={colors.textSecondary} />
              <Text style={[styles.completedTitle, { color: colors.textSecondary }]}>COMPLETED ({doneTasks})</Text>
            </View>
            <View style={styles.taskList}>
              {completedTodos.map((t) => (
                <View key={t.id} style={[styles.completedCard, { backgroundColor: theme === 'dark' ? '#242031' : '#FFFFFF' }]}>
                  <Ionicons name="checkmark-circle-outline" size={24} color="#10B981" />
                  <Text style={[styles.completedText, { color: colors.textSecondary }]}>{t.title}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Basic New Task Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New Task</Text>
            <Input value={title} onChangeText={setTitle} placeholder="What needs to be done?" />
            <View style={styles.modalActions}>
              <Button title="Save" onPress={saveTask} disabled={saving} style={{ flex: 1 }} />
              <Button title="Cancel" onPress={() => setModalVisible(false)} variant="outline" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    marginBottom: 20,
  },
  headerTitle: { fontSize: 32, fontWeight: '800' },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  scroll: { paddingHorizontal: 20, paddingBottom: 100 },
  progressCard: {
    padding: 20,
    borderRadius: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  progressText: { fontSize: 16, fontWeight: '700' },
  progressPercent: { fontSize: 16, fontWeight: '700' },
  progressBarBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 4 },
  filterBar: { flexDirection: 'row', marginBottom: 24 },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
  },
  chipText: { fontSize: 15, fontWeight: '700' },
  taskList: { gap: 12 },
  taskCard: {
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  taskRow: { flexDirection: 'row', alignItems: 'center' },
  circle: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  checkedIcon: { position: 'absolute' },
  taskContent: { flex: 1 },
  taskTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaIcon: { marginRight: 4 },
  metaText: { fontSize: 13, fontWeight: '600' },
  highBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  highBadgeText: { color: '#EF4444', fontSize: 12, fontWeight: '800' },
  completedSection: { marginTop: 32 },
  completedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  completedTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    opacity: 0.6,
  },
  completedText: { fontSize: 15, fontWeight: '600', textDecorationLine: 'line-through' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { padding: 24, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 20 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
});
