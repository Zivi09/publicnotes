import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { Memo } from '../types';

interface MemosState {
  memos: Memo[];
  loading: boolean;
  error: string | null;
  fetchMemos: (spaceId: string) => Promise<void>;
  addMemo: (data: Partial<Memo>) => Promise<Memo>;
  deleteMemo: (id: string) => Promise<void>;
  addReaction: (id: string, userId: string, emoji: string) => Promise<void>;
  subscribe: (spaceId: string, onUpdate: (memo: Memo) => void) => () => void;
}

export const useMemosStore = create<MemosState>((set, get) => ({
  memos: [],
  loading: false,
  error: null,

  fetchMemos: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const userId = pb.authStore.model?.id;
      const filter = spaceId
        ? `spaceId = "${spaceId}"`
        : `spaceId = "" && (authorId = "${userId}" || sharedWith ~ "${userId}")`;

      const list = await pb.collection('memos').getFullList<Memo>({
        filter,
        sort: 'created',
        expand: 'authorId,sharedWith',
      });
      set({ memos: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load memos', loading: false });
    }
  },

  addMemo: async (data) => {
    const record = await pb.collection('memos').create<Memo>(data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ memos: [...s.memos, record] }));
    return record;
  },

  deleteMemo: async (id) => {
    await pb.collection('memos').delete(id);
    set((s) => ({ memos: s.memos.filter((m) => m.id !== id) }));
  },

  addReaction: async (id, userId, emoji) => {
    const memo = get().memos.find((m) => m.id === id);
    if (!memo) return;
    const reactions = memo.reactions ?? [];
    const filtered = reactions.filter((r) => r.userId !== userId);
    const updated = await pb.collection('memos').update<Memo>(id, {
      reactions: [...filtered, { userId, emoji }],
    }, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ memos: s.memos.map((m) => (m.id === id ? updated : m)) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('memos').subscribe('*', (e) => {
      const isRelevant = spaceId
        ? e.record.spaceId === spaceId
        : e.record.spaceId === "" && (e.record.authorId === userId || e.record.sharedWith?.includes(userId));

      if (isRelevant) {
        get().fetchMemos(spaceId);
        onUpdate(e.record as unknown as Memo);
      }
    });
    return () => { unsubPromise.then(unsub => unsub()); };
  },
}));
