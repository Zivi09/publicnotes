import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue } from '../lib/syncQueue';
import { cancelTodoReminder, scheduleTodoReminder } from '../lib/notifications';
import type { Todo } from '../types';

interface TodosState {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  fetchTodos: (spaceId: string | null) => Promise<void>;
  addTodo: (data: Partial<Todo>) => Promise<Todo | null>;
  updateTodo: (id: string, data: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate?: (todo: Todo) => void) => () => void;
}

function mapDbTodo(t: any): Todo {
  return {
    id: t.id,
    spaceId: t.space_id ?? null,
    title: t.title,
    description: t.description || undefined,
    completed: Boolean(t.completed),
    dueDate: t.due_date || undefined,
    dueTime: t.due_time || undefined,
    reminderTime: t.reminder_time || undefined,
    priority: t.priority || 'Medium',
    category: t.category || undefined,
    assignedTo: t.assigned_to || [],
    completedBy: t.completed_by ?? null,
    completedAt: t.completed_at ?? null,
    authorId: t.author_id,
    created: t.created_at,
    updated: t.updated_at || t.created_at,
    author: t.author
      ? {
          id: t.author.id,
          email: t.author.email,
          name: t.author.name || '',
          avatar: t.author.avatar_url,
          created: t.author.created_at,
          updated: t.author.updated_at,
        }
      : undefined,
    completedByUser: t.completed_by_user
      ? {
          id: t.completed_by_user.id,
          email: t.completed_by_user.email,
          name: t.completed_by_user.name || '',
          avatar: t.completed_by_user.avatar_url,
          created: t.completed_by_user.created_at,
          updated: t.completed_by_user.updated_at,
        }
      : undefined,
  };
}

function toDbTodo(t: Todo) {
  return {
    id: t.id,
    space_id: t.spaceId || null,
    author_id: t.authorId,
    title: t.title,
    description: t.description || null,
    completed: Boolean(t.completed),
    due_date: t.dueDate || null,
    due_time: t.dueTime || null,
    reminder_time: t.reminderTime || null,
    priority: t.priority || 'Medium',
    category: t.category || null,
    assigned_to: t.assignedTo || [],
    completed_by: t.completedBy || null,
    completed_at: t.completedAt || null,
  };
}

function sortTodos(list: Todo[]): Todo[] {
  return [...list].sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));
}

export const useTodosStore = create<TodosState>((set, get) => ({
  todos: [],
  loading: false,
  error: null,

  fetchTodos: async (spaceId) => {
    const key = cacheKey('todos', spaceId);
    const cached = await readJson<Todo[]>(key, []);
    if (cached.length > 0) {
      set({ todos: cached, loading: false, error: null });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({ todos: cached, loading: false });
        return;
      }

      await flushSyncQueue();

      let query = supabase
        .from('todos')
        .select('*, author:users!author_id(*), completed_by_user:users!completed_by(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('due_date', { ascending: true });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'todos' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbTodo).filter((t) => !pendingDeleteIds.has(t.id));
      const cachedMap = new Map(cached.map((c) => [c.id, c]));

      pendingUpserts.forEach((_, id) => {
        const localItem = cachedMap.get(id);
        if (localItem) {
          list = sortTodos([localItem, ...list.filter((item) => item.id !== id)]);
        }
      });

      await writeJson(key, list);
      set({ todos: list, loading: false });
    } catch (e: any) {
      set({
        todos: cached,
        error: cached.length ? null : e?.message ?? 'Failed to load reminders',
        loading: false,
      });
    }
  },

  addTodo: async (data) => {
    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const authorId = session?.user?.id || data.authorId || LOCAL_GUEST_ID;
    const spaceId = data.spaceId || null;

    const localTodo: Todo = {
      id: generateUUID(),
      spaceId,
      title: data.title?.trim() || 'Untitled Reminder',
      description: data.description,
      completed: Boolean(data.completed),
      dueDate: data.dueDate,
      dueTime: data.dueTime,
      reminderTime: data.reminderTime,
      priority: data.priority || 'Medium',
      category: data.category,
      assignedTo: data.assignedTo || [],
      completedBy: null,
      completedAt: null,
      authorId,
      created: now,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextTodos = sortTodos([...get().todos, localTodo]);
    set({ todos: nextTodos });
    await writeJson(cacheKey('todos', spaceId), nextTodos);
    await scheduleTodoReminder(localTodo);

    if (!session?.user) {
      return localTodo;
    }

    const row = toDbTodo(localTodo);
    try {
      const { data: created, error } = await supabase
        .from('todos')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*), completed_by_user:users!completed_by(*)')
        .single();

      if (error) throw error;
      const synced = mapDbTodo(created);
      const updatedList = sortTodos(get().todos.map((t) => (t.id === localTodo.id ? synced : t)));
      set({ todos: updatedList });
      await writeJson(cacheKey('todos', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline todo queued for sync:', err);
      await enqueueSync({
        id: localTodo.id,
        table: 'todos',
        action: 'upsert',
        spaceId,
        payload: row,
        queuedAt: now,
      });
      return localTodo;
    }
  },

  updateTodo: async (id, data) => {
    const existing = get().todos.find((t) => t.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const updatedLocal: Todo = {
      ...existing,
      ...data,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextTodos = sortTodos(get().todos.map((t) => (t.id === id ? updatedLocal : t)));
    set({ todos: nextTodos });
    await writeJson(cacheKey('todos', existing.spaceId), nextTodos);
    await scheduleTodoReminder(updatedLocal);

    if (!session?.user) return;

    const row = toDbTodo(updatedLocal);
    try {
      const { data: updated, error } = await supabase
        .from('todos')
        .update({
          title: row.title,
          description: row.description,
          completed: row.completed,
          due_date: row.due_date,
          due_time: row.due_time,
          reminder_time: row.reminder_time,
          priority: row.priority,
          category: row.category,
          assigned_to: row.assigned_to,
          completed_by: row.completed_by,
          completed_at: row.completed_at,
          updated_at: now,
        })
        .eq('id', id)
        .select('*, author:users!author_id(*), completed_by_user:users!completed_by(*)')
        .single();

      if (error) throw error;
      const synced = mapDbTodo(updated);
      const syncedList = sortTodos(get().todos.map((t) => (t.id === id ? synced : t)));
      set({ todos: syncedList });
      await writeJson(cacheKey('todos', existing.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline todo update queued for sync:', err);
      await enqueueSync({
        id,
        table: 'todos',
        action: 'upsert',
        spaceId: existing.spaceId,
        payload: row,
        queuedAt: now,
      });
    }
  },

  deleteTodo: async (id) => {
    const existing = get().todos.find((t) => t.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextTodos = get().todos.filter((t) => t.id !== id);
    set({ todos: nextTodos });
    await writeJson(cacheKey('todos', spaceId), nextTodos);
    await cancelTodoReminder(id);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline todo delete queued for sync:', err);
      await enqueueSync({
        id,
        table: 'todos',
        action: 'delete',
        spaceId,
        queuedAt: new Date().toISOString(),
      });
    }
  },

  subscribe: (spaceId, onUpdate) => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active || !session?.user) return;
      channel = supabase
        .channel(`todos_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'todos',
            filter: spaceId ? `space_id=eq.${spaceId}` : undefined,
          },
          (payload: any) => {
            get().fetchTodos(spaceId);
            if (payload.new && onUpdate) {
              onUpdate(mapDbTodo(payload.new));
            }
          }
        )
        .subscribe();
    });

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  },
}));
