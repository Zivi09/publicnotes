import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue, uploadFileToSupabase } from '../lib/syncQueue';
import type { WishlistItem } from '../types';

interface FileInput {
  uri: string;
  type?: string;
  name?: string;
}

interface WishlistState {
  items: WishlistItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (spaceId: string | null) => Promise<void>;
  addItem: (data: Partial<WishlistItem>, file?: FileInput) => Promise<WishlistItem | null>;
  updateItem: (id: string, data: Partial<WishlistItem>, file?: FileInput) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null) => () => void;
}

function mapDbWishlist(i: any): WishlistItem {
  return {
    id: i.id,
    spaceId: i.space_id ?? null,
    title: i.title,
    imageUrl: i.image_url || undefined,
    price: i.price !== null && i.price !== undefined ? Number(i.price) : undefined,
    url: i.url || undefined,
    description: i.description || undefined,
    category: i.category || 'Other',
    favorited: Boolean(i.favorited),
    purchased: Boolean(i.purchased),
    authorId: i.author_id,
    created: i.created_at,
    updated: i.updated_at || i.created_at,
    author: i.author
      ? {
          id: i.author.id,
          email: i.author.email,
          name: i.author.name || '',
          avatar: i.author.avatar_url,
          created: i.author.created_at,
          updated: i.author.updated_at,
        }
      : undefined,
  };
}

function toDbWishlist(i: WishlistItem) {
  return {
    id: i.id,
    space_id: i.spaceId || null,
    author_id: i.authorId,
    title: i.title,
    image_url: i.imageUrl || null,
    price: i.price ?? null,
    url: i.url || null,
    description: i.description || null,
    category: i.category || 'Other',
    favorited: Boolean(i.favorited),
    purchased: Boolean(i.purchased),
  };
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchItems: async (spaceId) => {
    const key = cacheKey('wishlist_items', spaceId);
    const cached = await readJson<WishlistItem[]>(key, []);
    if (cached.length > 0) {
      set({ items: cached, loading: false, error: null });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({ items: cached, loading: false });
        return;
      }

      await flushSyncQueue();

      let query = supabase.from('wishlist_items').select('*, author:users!author_id(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'wishlist_items' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbWishlist).filter((i) => !pendingDeleteIds.has(i.id));
      const cachedMap = new Map(cached.map((c) => [c.id, c]));

      pendingUpserts.forEach((_, id) => {
        const localItem = cachedMap.get(id);
        if (localItem) {
          list = [localItem, ...list.filter((item) => item.id !== id)];
        }
      });

      await writeJson(key, list);
      set({ items: list, loading: false });
    } catch (e: any) {
      set({
        items: cached,
        error: cached.length ? null : e?.message ?? 'Failed to load wishlist',
        loading: false,
      });
    }
  },

  addItem: async (data, file) => {
    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const authorId = session?.user?.id || data.authorId || LOCAL_GUEST_ID;
    const spaceId = data.spaceId || null;

    const localItem: WishlistItem = {
      id: generateUUID(),
      spaceId,
      title: data.title?.trim() || 'Wishlist Item',
      imageUrl: file?.uri || data.imageUrl,
      price: data.price,
      url: data.url,
      description: data.description,
      category: data.category || 'Other',
      favorited: Boolean(data.favorited),
      purchased: Boolean(data.purchased),
      authorId,
      created: now,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextItems = [localItem, ...get().items];
    set({ items: nextItems });
    await writeJson(cacheKey('wishlist_items', spaceId), nextItems);

    if (!session?.user) {
      return localItem;
    }

    const row = toDbWishlist(localItem);
    try {
      if (file) {
        row.image_url = await uploadFileToSupabase(session.user.id, {
          ...file,
          bucket: 'wishlist',
        });
      }

      const { data: created, error } = await supabase
        .from('wishlist_items')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbWishlist(created);
      const updatedList = get().items.map((i) => (i.id === localItem.id ? synced : i));
      set({ items: updatedList });
      await writeJson(cacheKey('wishlist_items', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline wishlist item queued:', err);
      await enqueueSync({
        id: localItem.id,
        table: 'wishlist_items',
        action: 'upsert',
        spaceId,
        payload: row,
        localFile: file ? { ...file, bucket: 'wishlist' } : undefined,
        queuedAt: now,
      });
      return localItem;
    }
  },

  updateItem: async (id, data, file) => {
    const existing = get().items.find((i) => i.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const updatedLocal: WishlistItem = {
      ...existing,
      ...data,
      imageUrl: file?.uri || data.imageUrl || existing.imageUrl,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextItems = get().items.map((i) => (i.id === id ? updatedLocal : i));
    set({ items: nextItems });
    await writeJson(cacheKey('wishlist_items', existing.spaceId), nextItems);

    if (!session?.user) return;

    const row = toDbWishlist(updatedLocal);
    try {
      if (file) {
        row.image_url = await uploadFileToSupabase(session.user.id, {
          ...file,
          bucket: 'wishlist',
        });
      }

      const { data: updated, error } = await supabase
        .from('wishlist_items')
        .update({
          title: row.title,
          image_url: row.image_url,
          price: row.price,
          url: row.url,
          description: row.description,
          category: row.category,
          favorited: row.favorited,
          purchased: row.purchased,
          updated_at: now,
        })
        .eq('id', id)
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbWishlist(updated);
      const syncedList = get().items.map((i) => (i.id === id ? synced : i));
      set({ items: syncedList });
      await writeJson(cacheKey('wishlist_items', existing.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline wishlist update queued:', err);
      await enqueueSync({
        id,
        table: 'wishlist_items',
        action: 'upsert',
        spaceId: existing.spaceId,
        payload: row,
        localFile: file ? { ...file, bucket: 'wishlist' } : undefined,
        queuedAt: now,
      });
    }
  },

  deleteItem: async (id) => {
    const existing = get().items.find((i) => i.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextItems = get().items.filter((i) => i.id !== id);
    set({ items: nextItems });
    await writeJson(cacheKey('wishlist_items', spaceId), nextItems);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('wishlist_items').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline wishlist delete queued:', err);
      await enqueueSync({
        id,
        table: 'wishlist_items',
        action: 'delete',
        spaceId,
        queuedAt: new Date().toISOString(),
      });
    }
  },

  subscribe: (spaceId) => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active || !session?.user) return;
      channel = supabase
        .channel(`wishlist_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'wishlist_items',
            filter: spaceId ? `space_id=eq.${spaceId}` : undefined,
          },
          () => {
            get().fetchItems(spaceId);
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
