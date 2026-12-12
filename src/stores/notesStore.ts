import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue } from '../lib/syncQueue';
import type { Note } from '../types';

interface NotesState {
  notes: Note[];
  loading: boolean;
  error: string | null;
  fetchNotes: (spaceId: string | null) => Promise<void>;
  addNote: (data: Partial<Note>) => Promise<Note | null>;
  updateNote: (id: string, data: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate?: (note: Note) => void) => () => void;
}

function mapDbNote(n: any): Note {
  return {
    id: n.id,
    spaceId: n.space_id ?? null,
    title: n.title,
    content: n.content || '',
    category: n.category || 'Personal',
    emoji: n.emoji || undefined,
    authorId: n.author_id,
    lastEditedBy: n.last_edited_by ?? null,
    isPinned: Boolean(n.is_pinned),
    created: n.created_at,
    updated: n.updated_at || n.created_at,
    author: n.author
      ? {
          id: n.author.id,
          email: n.author.email,
          name: n.author.name || '',
          avatar: n.author.avatar_url,
          created: n.author.created_at,
          updated: n.author.updated_at,
        }
      : undefined,
    editor: n.editor
      ? {
          id: n.editor.id,
          email: n.editor.email,
          name: n.editor.name || '',
          avatar: n.editor.avatar_url,
          created: n.editor.created_at,
          updated: n.editor.updated_at,
        }
      : undefined,
  };
}

function toDbNote(n: Note) {
  return {
    id: n.id,
    space_id: n.spaceId || null,
    author_id: n.authorId,
    title: n.title,
    content: n.content || '',
    category: n.category || 'Personal',
    emoji: n.emoji || null,
    is_pinned: Boolean(n.isPinned),
    last_edited_by: n.lastEditedBy || null,
  };
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  loading: false,
  error: null,

  fetchNotes: async (spaceId) => {
    const key = cacheKey('notes', spaceId);
    const cached = await readJson<Note[]>(key, []);
    if (cached.length > 0) {
      set({ notes: cached, loading: false, error: null });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({ notes: cached, loading: false });
        return;
      }

      await flushSyncQueue();

      let query = supabase
        .from('notes')
        .select('*, author:users!author_id(*), editor:users!last_edited_by(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('updated_at', { ascending: false });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'notes' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbNote).filter((n) => !pendingDeleteIds.has(n.id));
      const cachedMap = new Map(cached.map((c) => [c.id, c]));

      pendingUpserts.forEach((op, id) => {
        const localItem = cachedMap.get(id);
        if (localItem) {
          list = [localItem, ...list.filter((item) => item.id !== id)];
        }
      });

      await writeJson(key, list);
      set({ notes: list, loading: false });
    } catch (e: any) {
      set({
        notes: cached,
        error: cached.length ? null : e?.message ?? 'Failed to load notes',
        loading: false,
      });
    }
  },

  addNote: async (data) => {
    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const authorId = session?.user?.id || data.authorId || LOCAL_GUEST_ID;
    const spaceId = data.spaceId || null;

    const localNote: Note = {
      id: generateUUID(),
      spaceId,
      title: data.title?.trim() || 'Untitled',
      content: data.content || '',
      category: data.category || 'Personal',
      emoji: data.emoji,
      authorId,
      lastEditedBy: authorId,
      isPinned: Boolean(data.isPinned),
      created: now,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextNotes = [localNote, ...get().notes];
    set({ notes: nextNotes });
    await writeJson(cacheKey('notes', spaceId), nextNotes);

    if (!session?.user) {
      return localNote;
    }

    const row = toDbNote(localNote);
    try {
      const { data: created, error } = await supabase
        .from('notes')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*), editor:users!last_edited_by(*)')
        .single();

      if (error) throw error;
      const synced = mapDbNote(created);
      const updatedList = get().notes.map((n) => (n.id === localNote.id ? synced : n));
      set({ notes: updatedList });
      await writeJson(cacheKey('notes', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline note queued for sync:', err);
      await enqueueSync({
        id: localNote.id,
        table: 'notes',
        action: 'upsert',
        spaceId,
        payload: row,
        queuedAt: now,
      });
      return localNote;
    }
  },

  updateNote: async (id, data) => {
    const existing = get().notes.find((n) => n.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const editorId = session?.user?.id || existing.authorId;

    const updatedLocal: Note = {
      ...existing,
      ...data,
      lastEditedBy: editorId,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextNotes = get().notes.map((n) => (n.id === id ? updatedLocal : n));
    set({ notes: nextNotes });
    await writeJson(cacheKey('notes', existing.spaceId), nextNotes);

    if (!session?.user) return;

    const row = toDbNote(updatedLocal);
    try {
      const { data: updated, error } = await supabase
        .from('notes')
        .update({
          title: row.title,
          content: row.content,
          category: row.category,
          emoji: row.emoji,
          is_pinned: row.is_pinned,
          last_edited_by: editorId,
          updated_at: now,
        })
        .eq('id', id)
        .select('*, author:users!author_id(*), editor:users!last_edited_by(*)')
        .single();

      if (error) throw error;
      const synced = mapDbNote(updated);
      const syncedList = get().notes.map((n) => (n.id === id ? synced : n));
      set({ notes: syncedList });
      await writeJson(cacheKey('notes', existing.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline note update queued for sync:', err);
      await enqueueSync({
        id,
        table: 'notes',
        action: 'upsert',
        spaceId: existing.spaceId,
        payload: row,
        queuedAt: now,
      });
    }
  },

  deleteNote: async (id) => {
    const existing = get().notes.find((n) => n.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextNotes = get().notes.filter((n) => n.id !== id);
    set({ notes: nextNotes });
    await writeJson(cacheKey('notes', spaceId), nextNotes);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('notes').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline note delete queued for sync:', err);
      await enqueueSync({
        id,
        table: 'notes',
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
        .channel(`notes_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notes',
            filter: spaceId ? `space_id=eq.${spaceId}` : undefined,
          },
          (payload: any) => {
            get().fetchNotes(spaceId);
            if (payload.new && onUpdate) {
              onUpdate(mapDbNote(payload.new));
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
