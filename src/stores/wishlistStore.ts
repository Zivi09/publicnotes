import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { WishlistItem } from '../types';

interface WishlistState {
  items: WishlistItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (spaceId: string) => Promise<void>;
  addItem: (data: Partial<WishlistItem>) => Promise<WishlistItem>;
  updateItem: (id: string, data: Partial<WishlistItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  subscribe: (spaceId: string) => () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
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

      const list = await pb.collection('wishlistItems').getFullList<WishlistItem>({
        filter,
        sort: '-created',
        expand: 'authorId,sharedWith',
      });
      set({ items: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load wishlist', loading: false });
    }
  },

  addItem: async (data) => {
    const record = await pb.collection('wishlistItems').create<WishlistItem>(data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ items: [record, ...s.items] }));
    return record;
  },

  updateItem: async (id, data) => {
    const updated = await pb.collection('wishlistItems').update<WishlistItem>(id, data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...updated } : i)) }));
  },

  deleteItem: async (id) => {
    await pb.collection('wishlistItems').delete(id);
    set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
  },

  subscribe: (spaceId) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('wishlistItems').subscribe('*', (e) => {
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
