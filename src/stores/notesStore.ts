import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Note } from '../types';

interface NotesState {
  notes: Note[];
  loading: boolean;
  error: string | null;
  fetchNotes: (spaceId: string | null) => Promise<void>;
  addNote: (data: Partial<Note>) => Promise<Note | null>;
  updateNote: (id: string, data: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate: (note: Note) => void) => () => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  loading: false,
  error: null,

  fetchNotes: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('notes')
        .select(`*, author:users!author_id(*), editor:users!last_edited_by(*)`);

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', user.id).is('space_id', null);
      }

      const { data, error } = await query.order('updated_at', { ascending: false });
      
      if (error) throw error;
      
      const list = (data || []).map((n: any) => ({
        ...n,
        id: n.id,
        authorId: n.author_id,
        spaceId: n.space_id,
        isPinned: n.is_pinned,
        lastEditedBy: n.last_edited_by,
        created: n.created_at,
        updated: n.updated_at,
      }));

      set({ notes: list as any, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load notes', loading: false });
    }
  },

  addNote: async (data) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: newNote, error } = await supabase
        .from('notes')
        .insert({
          title: data.title,
          content: data.content,
          category: data.category,
          space_id: data.spaceId || null,
          author_id: user.id,
          is_pinned: data.isPinned || false,
        })
        .select()
        .single();

      if (error) throw error;
      
      const record = {
        ...newNote,
        id: newNote.id,
        authorId: newNote.author_id,
        spaceId: newNote.space_id,
        created: newNote.created_at,
        updated: newNote.updated_at,
      } as any;

      set((s) => ({ notes: [record, ...s.notes] }));
      return record;
    } catch (err) {
      console.error('Add note error:', err);
      return null;
    }
  },

  updateNote: async (id, data) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: updated, error } = await supabase
        .from('notes')
        .update({
          ...data,
          last_edited_by: user.id,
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
        notes: s.notes.map((n) => (n.id === id ? updatedRecord : n)),
      }));
    } catch (err) {
      console.error('Update note error:', err);
    }
  },

  deleteNote: async (id) => {
    await supabase.from('notes').delete().eq('id', id);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const channel = supabase
      .channel(`notes_space_${spaceId || 'personal'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notes',
          filter: spaceId ? `space_id=eq.${spaceId}` : `space_id=is.null`,
        },
        (payload: any) => {
          get().fetchNotes(spaceId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
}));

