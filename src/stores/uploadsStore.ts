import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue, uploadFileToSupabase } from '../lib/syncQueue';
import type { Upload } from '../types';

interface FileInput {
  uri: string;
  type?: string;
  name?: string;
}

interface UploadsState {
  uploads: Upload[];
  loading: boolean;
  error: string | null;
  fetchUploads: (spaceId: string | null) => Promise<void>;
  addUpload: (data: Partial<Upload>, file: FileInput) => Promise<Upload | null>;
  updateUpload: (id: string, data: Partial<Upload>) => Promise<void>;
  deleteUpload: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null) => () => void;
}

function mapDbUpload(u: any): Upload {
  return {
    id: u.id,
    spaceId: u.space_id ?? null,
    imageUrl: u.image_url,
    title: u.title,
    description: u.description || undefined,
    category: u.category || 'Other',
    favorited: Boolean(u.favorited),
    authorId: u.author_id,
    created: u.created_at,
    updated: u.updated_at || u.created_at,
    author: u.author
      ? {
          id: u.author.id,
          email: u.author.email,
          name: u.author.name || '',
          avatar: u.author.avatar_url,
          created: u.author.created_at,
          updated: u.author.updated_at,
        }
      : undefined,
  };
}

function toDbUpload(u: Upload) {
  return {
    id: u.id,
    space_id: u.spaceId || null,
    author_id: u.authorId,
    title: u.title,
    description: u.description || null,
    category: u.category || 'Other',
    image_url: u.imageUrl,
    favorited: Boolean(u.favorited),
  };
}

export const useUploadsStore = create<UploadsState>((set, get) => ({
  uploads: [],
  loading: false,
  error: null,

  fetchUploads: async (spaceId) => {
    const key = cacheKey('uploads', spaceId);
    const cached = await readJson<Upload[]>(key, []);
    if (cached.length > 0) {
      set({ uploads: cached, loading: false, error: null });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({ uploads: cached, loading: false });
        return;
      }

      await flushSyncQueue();

      let query = supabase.from('uploads').select('*, author:users!author_id(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'uploads' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbUpload).filter((u) => !pendingDeleteIds.has(u.id));
      const cachedMap = new Map(cached.map((c) => [c.id, c]));

      pendingUpserts.forEach((_, id) => {
        const localItem = cachedMap.get(id);
        if (localItem) {
          list = [localItem, ...list.filter((item) => item.id !== id)];
        }
      });

      await writeJson(key, list);
      set({ uploads: list, loading: false });
    } catch (e: any) {
      set({
        uploads: cached,
        error: cached.length ? null : e?.message ?? 'Failed to load photos',
        loading: false,
      });
    }
  },

  addUpload: async (data, file) => {
    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const authorId = session?.user?.id || data.authorId || LOCAL_GUEST_ID;
    const spaceId = data.spaceId || null;

    const localUpload: Upload = {
      id: generateUUID(),
      spaceId,
      imageUrl: file.uri,
      title: data.title?.trim() || 'Memory',
      description: data.description,
      category: data.category || 'Other',
      favorited: Boolean(data.favorited),
      authorId,
      created: now,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextUploads = [localUpload, ...get().uploads];
    set({ uploads: nextUploads });
    await writeJson(cacheKey('uploads', spaceId), nextUploads);

    if (!session?.user) {
      return localUpload;
    }

    const row = toDbUpload(localUpload);
    try {
      row.image_url = await uploadFileToSupabase(session.user.id, {
        ...file,
        bucket: 'uploads',
      });

      const { data: created, error } = await supabase
        .from('uploads')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbUpload(created);
      const updatedList = get().uploads.map((u) => (u.id === localUpload.id ? synced : u));
      set({ uploads: updatedList });
      await writeJson(cacheKey('uploads', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline upload queued for sync:', err);
      await enqueueSync({
        id: localUpload.id,
        table: 'uploads',
        action: 'upsert',
        spaceId,
        payload: row,
        localFile: { ...file, bucket: 'uploads' },
        queuedAt: now,
      });
      return localUpload;
    }
  },

  updateUpload: async (id, data) => {
    const existing = get().uploads.find((u) => u.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const updatedLocal: Upload = {
      ...existing,
      ...data,
      updated: now,
      pendingSync: Boolean(session?.user),
    };

    const nextUploads = get().uploads.map((u) => (u.id === id ? updatedLocal : u));
    set({ uploads: nextUploads });
    await writeJson(cacheKey('uploads', existing.spaceId), nextUploads);

    if (!session?.user) return;

    const row = toDbUpload(updatedLocal);
    try {
      const { data: updated, error } = await supabase
        .from('uploads')
        .update({
          title: row.title,
          description: row.description,
          category: row.category,
          favorited: row.favorited,
          updated_at: now,
        })
        .eq('id', id)
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbUpload(updated);
      const syncedList = get().uploads.map((u) => (u.id === id ? synced : u));
      set({ uploads: syncedList });
      await writeJson(cacheKey('uploads', existing.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline upload update queued:', err);
      await enqueueSync({
        id,
        table: 'uploads',
        action: 'upsert',
        spaceId: existing.spaceId,
        payload: row,
        queuedAt: now,
      });
    }
  },

  deleteUpload: async (id) => {
    const existing = get().uploads.find((u) => u.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextUploads = get().uploads.filter((u) => u.id !== id);
    set({ uploads: nextUploads });
    await writeJson(cacheKey('uploads', spaceId), nextUploads);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('uploads').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline upload delete queued:', err);
      await enqueueSync({
        id,
        table: 'uploads',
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
        .channel(`uploads_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'uploads',
            filter: spaceId ? `space_id=eq.${spaceId}` : undefined,
          },
          () => {
            get().fetchUploads(spaceId);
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
