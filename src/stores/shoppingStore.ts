import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue, uploadFileToSupabase } from '../lib/syncQueue';
import type { ShoppingItem } from '../types';

interface FileInput {
  uri: string;
  type?: string;
  name?: string;
}

interface ShoppingState {
  items: ShoppingItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (spaceId: string | null) => Promise<void>;
  addItem: (data: Partial<ShoppingItem>, file?: FileInput) => Promise<ShoppingItem | null>;
  updateItem: (id: string, data: Partial<ShoppingItem>, file?: FileInput) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null) => () => void;
}

function mapDbShopping(i: any): ShoppingItem {
  return {
    id: i.id,
    spaceId: i.space_id ?? null,
    name: i.name,
    quantity: i.quantity ?? 1,
    unit: i.unit || 'pcs',
    checked: Boolean(i.checked),
    imageUrl: i.image_url || undefined,
    notes: i.notes || undefined,
    category: i.category || 'Other',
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

function toDbShopping(i: ShoppingItem) {
  return {
    id: i.id,
    space_id: i.spaceId || null,
    author_id: i.authorId,
    name: i.name,
    quantity: i.quantity ?? 1,
    unit: i.unit || 'pcs',
    checked: Boolean(i.checked),
    category: i.category || 'Other',
    notes: i.notes || null,
    image_url: i.imageUrl || null,
  };
}

export const useShoppingStore = create<ShoppingState>((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchItems: async (spaceId) => {
    const key = cacheKey('shopping_items', spaceId);
    const cached = await readJson<ShoppingItem[]>(key, []);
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

      let query = supabase.from('shopping_items').select('*, author:users!author_id(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'shopping_items' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbShopping).filter((i) => !pendingDeleteIds.has(i.id));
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
        error: cached.length ? null : e?.message ?? 'Failed to load items',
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

    const localItem: ShoppingItem = {
      id: generateUUID(),
      spaceId,
      name: data.name?.trim() || 'Item',
      quantity: data.quantity ?? 1,
      unit: data.unit || 'pcs',
      checked: Boolean(data.checked),
      imageUrl: file?.uri || data.imageUrl,
      notes: data.notes,
      category: data.category || 'Other',
      authorId,
      created: now,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextItems = [localItem, ...get().items];
    set({ items: nextItems });
    await writeJson(cacheKey('shopping_items', spaceId), nextItems);

    if (!session?.user) {
      return localItem;
    }

    const row = toDbShopping(localItem);
    try {
      if (file) {
        row.image_url = await uploadFileToSupabase(session.user.id, {
          ...file,
          bucket: 'shopping',
        });
      }

      const { data: created, error } = await supabase
        .from('shopping_items')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbShopping(created);
      const updatedList = get().items.map((i) => (i.id === localItem.id ? synced : i));
      set({ items: updatedList });
      await writeJson(cacheKey('shopping_items', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline shopping item queued:', err);
      await enqueueSync({
        id: localItem.id,
        table: 'shopping_items',
        action: 'upsert',
        spaceId,
        payload: row,
        localFile: file ? { ...file, bucket: 'shopping' } : undefined,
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

    const updatedLocal: ShoppingItem = {
      ...existing,
      ...data,
      imageUrl: file?.uri || data.imageUrl || existing.imageUrl,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextItems = get().items.map((i) => (i.id === id ? updatedLocal : i));
    set({ items: nextItems });
    await writeJson(cacheKey('shopping_items', existing.spaceId), nextItems);

    if (!session?.user) return;

    const row = toDbShopping(updatedLocal);
    try {
      if (file) {
        row.image_url = await uploadFileToSupabase(session.user.id, {
          ...file,
          bucket: 'shopping',
        });
      }

      const { data: updated, error } = await supabase
        .from('shopping_items')
        .update({
          name: row.name,
          quantity: row.quantity,
          unit: row.unit,
          checked: row.checked,
          category: row.category,
          notes: row.notes,
          image_url: row.image_url,
          updated_at: now,
        })
        .eq('id', id)
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbShopping(updated);
      const syncedList = get().items.map((i) => (i.id === id ? synced : i));
      set({ items: syncedList });
      await writeJson(cacheKey('shopping_items', existing.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline shopping update queued:', err);
      await enqueueSync({
        id,
        table: 'shopping_items',
        action: 'upsert',
        spaceId: existing.spaceId,
        payload: row,
        localFile: file ? { ...file, bucket: 'shopping' } : undefined,
        queuedAt: now,
      });
    }
  },

  deleteItem: async (id) => {
    const existing = get().items.find((i) => i.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextItems = get().items.filter((i) => i.id !== id);
    set({ items: nextItems });
    await writeJson(cacheKey('shopping_items', spaceId), nextItems);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('shopping_items').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline shopping delete queued:', err);
      await enqueueSync({
        id,
        table: 'shopping_items',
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
        .channel(`shopping_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'shopping_items',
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
