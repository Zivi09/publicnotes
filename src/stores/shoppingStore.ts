import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { ShoppingItem } from '../types';

interface ShoppingState {
  items: ShoppingItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (spaceId: string) => Promise<void>;
  addItem: (data: Partial<ShoppingItem>) => Promise<ShoppingItem>;
  updateItem: (id: string, data: Partial<ShoppingItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  subscribe: (spaceId: string) => () => void;
}

export const useShoppingStore = create<ShoppingState>((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchItems: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const userId = pb.authStore.model?.id;
      const filter = spaceId
        ? `spaceId = "${spaceId}"`
        : `spaceId = "" && (authorId = "${userId}" || sharedWith ~ "${userId}")`;

      const list = await pb.collection('shoppingItems').getFullList<ShoppingItem>({
        filter,
        sort: '-created',
        expand: 'authorId,sharedWith',
      });
      set({ items: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load items', loading: false });
    }
  },

  addItem: async (data) => {
    const record = await pb.collection('shoppingItems').create<ShoppingItem>(data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ items: [record, ...s.items] }));
    return record;
  },

  updateItem: async (id, data) => {
    const updated = await pb.collection('shoppingItems').update<ShoppingItem>(id, data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...updated } : i)) }));
  },

  deleteItem: async (id) => {
    await pb.collection('shoppingItems').delete(id);
    set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
  },

  subscribe: (spaceId) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('shoppingItems').subscribe('*', (e) => {
      const isRelevant = spaceId
        ? e.record.spaceId === spaceId
        : e.record.spaceId === "" && (e.record.authorId === userId || e.record.sharedWith?.includes(userId));

      if (isRelevant) {
        get().fetchItems(spaceId);
      }
    });
    return () => { unsubPromise.then(unsub => unsub()); };
  },
}));
