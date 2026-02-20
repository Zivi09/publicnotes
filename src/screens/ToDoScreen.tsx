import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, Alert, Platform } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Card, Avatar, FAB, Input, Button, LoadingSpinner } from '../components';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { PRIORITIES } from '../config/constants';
import RNDatePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import type { Todo } from '../types';

type Filter = 'active' | 'completed' | 'all';

export function ToDoScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { todos, loading, fetchTodos, addTodo, updateTodo, deleteTodo, subscribe } = useTodosStore();
  const [filter, setFilter] = useState<Filter>('active');
  const [modalVisible, setModalVisible] = useState(!!route.params?.openAdd);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Todo | null>(null);

  useEffect(() => {
    fetchTodos(activeSpaceId as any);
  }, [activeSpaceId]);
  useEffect(() => {
    return subscribe(activeSpaceId as any, () => { });
  }, [activeSpaceId]);

  const filtered = todos.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setDueDate(new Date().toISOString().split('T')[0]);
    setDueTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    setModalVisible(true);
  };

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDueDate(selectedDate.toISOString().split('T')[0]);
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const time = selectedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      setDueTime(time);
    }
  };

  const saveTask = async () => {
    if (!title.trim() || !user) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    setSaving(true);
    const payload: any = editing
      ? { title: title.trim(), description, priority, dueDate: dueDate || undefined, dueTime: dueTime || undefined }
      : {
        spaceId: activeSpaceId ?? "",
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate || undefined,
        dueTime: dueTime || undefined,
        completed: false,
        authorId: user.id,
      };

    try {
      if (editing) {
        await updateTodo(editing.id, payload);
      } else {
        await addTodo(payload);
      }
      setModalVisible(false);
    } catch (e: any) {
      console.error('Save Task Error:', e);
      Alert.alert('Error', e?.message ?? 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (t: Todo) => {
    await updateTodo(t.id, {
      completed: !t.completed,
      completedBy: !t.completed ? user?.id : undefined,
      completedAt: !t.completed ? new Date().toISOString() : undefined,
    });
  };

  const getDueStyle = (t: Todo) => {
    if (!t.dueDate) return { color: colors.textSecondary };
    const d = new Date(t.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    if (d < today) return { color: colors.error };
    if (d.getTime() === today.getTime()) return { color: colors.warning };
    return { color: colors.primary };
  };

  const renderItem = ({ item }: { item: Todo }) => (
    <Card style={[styles.taskCard, item.completed ? { opacity: 0.7 } : null]}>
      <Pressable style={styles.taskRow} onPress={() => toggleComplete(item)}>
        <View style={[styles.checkbox, item.completed && { backgroundColor: colors.primary }]}>
          {item.completed && <Text style={styles.check}>✓</Text>}
        </View>
        <View style={styles.taskBody}>
          <Text style={[styles.taskTitle, { color: colors.text }, item.completed && styles.strike]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.due, getDueStyle(item)]}>
            {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'No date'} {item.dueTime ?? ''}
          </Text>
          {item.completed && item.completedAt && (
            <Text style={[styles.completedBy, { color: colors.textSecondary }]}>Completed by {item.expand?.completedBy?.name ?? 'Partner'}</Text>
          )}
        </View>
        <Avatar user={item.expand?.authorId ?? user} size={28} />
      </Pressable>
    </Card>
  );

  if (loading && todos.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Our To-Dos</Text>
      <View style={styles.tabs}>
        {(['active', 'completed', 'all'] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.tab, filter === f && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: colors.text }]}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No tasks yet. Add one!</Text>
        </View>
      ) : (
        <FlatList data={filtered} keyExtractor={(item) => item.id} renderItem={renderItem} contentContainerStyle={styles.list} />
      )}
      <FAB onPress={openAdd} icon="➕" />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{editing ? 'Edit Task' : 'New Task'}</Text>
            <Input label="Title" value={title} onChangeText={setTitle} placeholder="Task title" />
            <Input label="Description" value={description} onChangeText={setDescription} placeholder="Optional" />
            <View style={styles.priorityRow}>
              {PRIORITIES.map((p) => (
                <Button
                  key={p}
                  title={p}
                  onPress={() => setPriority(p)}
                  variant={priority === p ? 'primary' : 'outline'}
                  style={styles.priorityBtn}
                />
              ))}
            </View>
            <Pressable onPress={() => setShowDatePicker(true)}>
              <View pointerEvents="none">
                <Input label="Due date" value={dueDate} placeholder="Select Date" />
              </View>
            </Pressable>

            <Pressable onPress={() => setShowTimePicker(true)}>
              <View pointerEvents="none">
                <Input label="Time" value={dueTime} placeholder="Select Time" />
              </View>
            </Pressable>

            {showDatePicker && (
              <RNDatePicker
                value={dueDate ? new Date(dueDate) : new Date()}
                mode="date"
                display="default"
                onChange={onDateChange}
              />
            )}

            {showTimePicker && (
              <RNDatePicker
                value={new Date()}
                mode="time"
                display="default"
                is24Hour={true}
                onChange={onTimeChange}
              />
            )}

            <View style={styles.modalActions}>
              <Button title="Save Task" onPress={saveTask} disabled={saving} style={styles.saveBtn} />
              <Button title="Cancel" onPress={() => setModalVisible(false)} variant="outline" style={styles.cancelBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', margin: 16 },
  tabs: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12 },
  tab: { paddingVertical: 8, marginRight: 16 },
  tabText: { fontSize: 16, fontWeight: '500' },
  list: { padding: 16, paddingBottom: 100 },
  taskCard: { marginBottom: 8 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  check: { color: '#fff', fontSize: 14, fontWeight: '700' },
  taskBody: { flex: 1 },
  taskTitle: { fontSize: 16, fontWeight: '600' },
  strike: { textDecorationLine: 'line-through' },
  due: { fontSize: 12, marginTop: 2 },
  completedBy: { fontSize: 11, marginTop: 2 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  priorityRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  priorityBtn: { flex: 1 },
  saveBtn: { flex: 1 },
  cancelBtn: { flex: 1 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});
