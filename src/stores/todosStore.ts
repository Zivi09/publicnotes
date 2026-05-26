import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Todo } from '../types';

interface TodosState {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  fetchTodos: (spaceId: string | null) => Promise<void>;
  addTodo: (data: Partial<Todo>) => Promise<Todo | null>;
  updateTodo: (id: string, data: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate: (todo: Todo) => void) => () => void;
}

export const useTodosStore = create<TodosState>((set, get) => ({
  todos: [],
  loading: false,
  error: null,

  fetchTodos: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('todos')
        .select(`*, author:users!author_id(*), completed_by:users!completed_by(*)`);

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', user.id).is('space_id', null);
      }

      const { data, error } = await query.order('due_date', { ascending: true });
      
      if (error) throw error;
      
      const list = (data || []).map(t => ({
        ...t,
        id: t.id,
        authorId: t.author_id,
        spaceId: t.space_id,
        dueDate: t.due_date,
        dueTime: t.due_time,
        completedBy: t.completed_by,
        completedAt: t.completed_at,
        assignedTo: t.assigned_to,
        created: t.created_at,
        updated: t.updated_at,
      }));

      set({ todos: list as any, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load todos', loading: false });
    }
  },

  addTodo: async (data) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: newTodo, error } = await supabase
        .from('todos')
        .insert({
          title: data.title,
          description: data.description,
          due_date: data.dueDate,
          due_time: data.dueTime,
          priority: data.priority,
          category: data.category,
          space_id: data.spaceId || null,
          author_id: user.id,
          assigned_to: data.assignedTo || [],
        })
        .select()
        .single();

      if (error) throw error;
      
      const record = {
        ...newTodo,
        id: newTodo.id,
        authorId: newTodo.author_id,
        spaceId: newTodo.space_id,
        created: newTodo.created_at,
        updated: newTodo.updated_at,
      } as any;

      set((s) => ({ todos: [...s.todos, record].sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')) }));
      return record;
    } catch (err) {
      console.error('Add todo error:', err);
      return null;
    }
  },

  updateTodo: async (id, data) => {
    try {
      const { data: updated, error } = await supabase
        .from('todos')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      const updatedRecord = {
        ...updated,
        id: updated.id,
        authorId: updated.author_id,
        spaceId: updated.space_id,
        created: updated.created_at,
        updated: updated.updated_at,
      } as any;

      set((s) => ({
        todos: s.todos.map((t) => (t.id === id ? updatedRecord : t)).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
      }));
    } catch (err) {
      console.error('Update todo error:', err);
    }
  },

  deleteTodo: async (id) => {
    await supabase.from('todos').delete().eq('id', id);
    set((s) => ({ todos: s.todos.filter((t) => t.id !== id) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const channel = supabase
      .channel(`todos_space_${spaceId || 'personal'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'todos',
          filter: spaceId ? `space_id=eq.${spaceId}` : `space_id=is.null`,
        },
        (payload) => {
          get().fetchTodos(spaceId);
          if (payload.new) {
            onUpdate(payload.new as any);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
}));

