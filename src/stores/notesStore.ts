import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { Note } from '../types';

interface NotesState {
  notes: Note[];
  loading: boolean;
  error: string | null;
  fetchNotes: (spaceId: string) => Promise<void>;
  addNote: (data: Partial<Note>) => Promise<Note>;
  updateNote: (id: string, data: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  subscribe: (spaceId: string, onUpdate: (note: Note) => void) => () => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  loading: false,
  error: null,

  fetchNotes: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const userId = pb.authStore.model?.id;
      const filter = spaceId
        ? `spaceId = "${spaceId}"`
        : `spaceId = "" && (authorId = "${userId}" || sharedWith ~ "${userId}")`;

      const list = await pb.collection('notes').getFullList<Note>({
        filter,
        sort: '-updated',
        expand: 'authorId,lastEditedBy,sharedWith',
      });
      set({ notes: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load notes', loading: false });
    }
  },

  addNote: async (data) => {
    const record = await pb.collection('notes').create<Note>(data as any, {
      expand: 'authorId,lastEditedBy,sharedWith',
    });
    set((s) => ({ notes: [record, ...s.notes] }));
    return record;
  },

  updateNote: async (id, data) => {
    const updated = await pb.collection('notes').update<Note>(id, data as any, {
      expand: 'authorId,lastEditedBy,sharedWith',
    });
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? { ...n, ...updated } : n)),
    }));
  },

  deleteNote: async (id) => {
    await pb.collection('notes').delete(id);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('notes').subscribe('*', (e) => {
      const isRelevant = spaceId
        ? e.record.spaceId === spaceId
        : e.record.spaceId === "" && (e.record.authorId === userId || e.record.sharedWith?.includes(userId));

      if (isRelevant) {
        onUpdate(e.record as unknown as Note);
      }
    });
    return () => { unsubPromise.then(unsub => unsub()); };
  },
}));
