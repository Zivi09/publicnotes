import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { Todo } from '../types';

interface TodosState {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  fetchTodos: (spaceId: string) => Promise<void>;
  addTodo: (data: Partial<Todo>) => Promise<Todo>;
  updateTodo: (id: string, data: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  subscribe: (spaceId: string, onUpdate: (todo: Todo) => void) => () => void;
}

export const useTodosStore = create<TodosState>((set, get) => ({
  todos: [],
  loading: false,
  error: null,

  fetchTodos: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const userId = pb.authStore.model?.id;
      const filter = spaceId
        ? `spaceId = "${spaceId}"`
        : `spaceId = "" && (authorId = "${userId}" || sharedWith ~ "${userId}")`;

      const list = await pb.collection('todos').getFullList<Todo>({
        filter,
        sort: 'dueDate,dueTime,created',
        expand: 'authorId,completedBy,assignedTo,sharedWith',
      });
      set({ todos: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load todos', loading: false });
    }
  },

  addTodo: async (data) => {
    const record = await pb.collection('todos').create<Todo>(data as any, {
      expand: 'authorId,completedBy,assignedTo,sharedWith',
    });
    set((s) => ({ todos: [...s.todos, record].sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')) }));
    return record;
  },

  updateTodo: async (id, data) => {
    const updated = await pb.collection('todos').update<Todo>(id, data as any, {
      expand: 'authorId,completedBy,assignedTo,sharedWith',
    });
    set((s) => ({
      todos: s.todos.map((t) => (t.id === id ? { ...t, ...updated } : t)).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
    }));
  },

  deleteTodo: async (id) => {
    await pb.collection('todos').delete(id);
    set((s) => ({ todos: s.todos.filter((t) => t.id !== id) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('todos').subscribe('*', (e) => {
      const isRelevant = spaceId
        ? e.record.spaceId === spaceId
        : e.record.spaceId === "" && (e.record.authorId === userId || e.record.sharedWith?.includes(userId));

      if (isRelevant) {
        get().fetchTodos(spaceId);
        onUpdate(e.record as unknown as Todo);
      }
    });
    return () => { unsubPromise.then(unsub => unsub()); };
  },
}));
