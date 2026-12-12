import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { cacheKey, generateUUID, LOCAL_GUEST_ID, readJson, writeJson } from '../lib/storage';
import { enqueueSync, flushSyncQueue, getSyncQueue } from '../lib/syncQueue';
import type { Memo } from '../types';

interface MemosState {
  memos: Memo[];
  loading: boolean;
  error: string | null;
  fetchMemos: (spaceId: string | null) => Promise<void>;
  addMemo: (data: Partial<Memo>) => Promise<Memo | null>;
  deleteMemo: (id: string) => Promise<void>;
  toggleReaction: (id: string, userId: string, emoji: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate?: (memo: Memo) => void) => () => void;
}

function normalizeReactions(raw: any): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

function mapDbMemo(m: any): Memo {
  return {
    id: m.id,
    spaceId: m.space_id ?? null,
    content: m.content,
    authorId: m.author_id,
    reactions: normalizeReactions(m.reactions),
    created: m.created_at,
    author: m.author
      ? {
          id: m.author.id,
          email: m.author.email,
          name: m.author.name || '',
          avatar: m.author.avatar_url,
          created: m.author.created_at,
          updated: m.author.updated_at,
        }
      : undefined,
  };
}

function toDbMemo(m: Memo) {
  return {
    id: m.id,
    space_id: m.spaceId || null,
    author_id: m.authorId,
    content: m.content,
    reactions: m.reactions || {},
  };
}

export const useMemosStore = create<MemosState>((set, get) => ({
  memos: [],
  loading: false,
  error: null,

  fetchMemos: async (spaceId) => {
    const key = cacheKey('memos', spaceId);
    const cached = await readJson<Memo[]>(key, []);
    if (cached.length > 0) {
      set({ memos: cached, loading: false, error: null });
    } else {
      set({ loading: true, error: null });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({ memos: cached, loading: false });
        return;
      }

      await flushSyncQueue();

      let query = supabase.from('memos').select('*, author:users!author_id(*)');

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', session.user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: true });
      if (error) throw error;

      const pending = (await getSyncQueue()).filter(
        (op) => op.table === 'memos' && (op.spaceId ?? null) === (spaceId ?? null)
      );
      const pendingDeleteIds = new Set(pending.filter((p) => p.action === 'delete').map((p) => p.id));
      const pendingUpserts = new Map(
        pending.filter((p) => p.action === 'upsert').map((p) => [p.id, p])
      );

      let list = (data || []).map(mapDbMemo).filter((m) => !pendingDeleteIds.has(m.id));
      const cachedMap = new Map(cached.map((c) => [c.id, c]));

      pendingUpserts.forEach((_, id) => {
        const localItem = cachedMap.get(id);
        if (localItem) {
          list = [...list.filter((item) => item.id !== id), localItem];
        }
      });

      await writeJson(key, list);
      set({ memos: list, loading: false });
    } catch (e: any) {
      set({
        memos: cached,
        error: cached.length ? null : e?.message ?? 'Failed to load memos',
        loading: false,
      });
    }
  },

  addMemo: async (data) => {
    const now = new Date().toISOString();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const authorId = session?.user?.id || data.authorId || LOCAL_GUEST_ID;
    const spaceId = data.spaceId || null;

    const localMemo: Memo = {
      id: generateUUID(),
      spaceId,
      content: data.content?.trim() || '',
      authorId,
      reactions: {},
      created: now,
      pendingSync: Boolean(session?.user),
    };

    const nextMemos = [...get().memos, localMemo];
    set({ memos: nextMemos });
    await writeJson(cacheKey('memos', spaceId), nextMemos);

    if (!session?.user) {
      return localMemo;
    }

    const row = toDbMemo(localMemo);
    try {
      const { data: created, error } = await supabase
        .from('memos')
        .upsert(row, { onConflict: 'id' })
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbMemo(created);
      const updatedList = get().memos.map((m) => (m.id === localMemo.id ? synced : m));
      set({ memos: updatedList });
      await writeJson(cacheKey('memos', spaceId), updatedList);
      return synced;
    } catch (err) {
      console.warn('Offline memo queued for sync:', err);
      await enqueueSync({
        id: localMemo.id,
        table: 'memos',
        action: 'upsert',
        spaceId,
        payload: row,
        queuedAt: now,
      });
      return localMemo;
    }
  },

  deleteMemo: async (id) => {
    const existing = get().memos.find((m) => m.id === id);
    const spaceId = existing?.spaceId ?? null;
    const nextMemos = get().memos.filter((m) => m.id !== id);
    set({ memos: nextMemos });
    await writeJson(cacheKey('memos', spaceId), nextMemos);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { error } = await supabase.from('memos').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.warn('Offline memo delete queued for sync:', err);
      await enqueueSync({
        id,
        table: 'memos',
        action: 'delete',
        spaceId,
        queuedAt: new Date().toISOString(),
      });
    }
  },

  toggleReaction: async (id, userId, emoji) => {
    const memo = get().memos.find((m) => m.id === id);
    if (!memo) return;

    const reactions = { ...(memo.reactions || {}) };
    if (reactions[userId] === emoji) {
      delete reactions[userId];
    } else {
      reactions[userId] = emoji;
    }

    const updatedLocal: Memo = { ...memo, reactions };
    const nextMemos = get().memos.map((m) => (m.id === id ? updatedLocal : m));
    set({ memos: nextMemos });
    await writeJson(cacheKey('memos', memo.spaceId), nextMemos);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    try {
      const { data: updated, error } = await supabase
        .from('memos')
        .update({ reactions })
        .eq('id', id)
        .select('*, author:users!author_id(*)')
        .single();

      if (error) throw error;
      const synced = mapDbMemo(updated);
      const syncedList = get().memos.map((m) => (m.id === id ? synced : m));
      set({ memos: syncedList });
      await writeJson(cacheKey('memos', memo.spaceId), syncedList);
    } catch (err) {
      console.warn('Offline reaction queued for sync:', err);
      await enqueueSync({
        id,
        table: 'memos',
        action: 'upsert',
        spaceId: memo.spaceId,
        payload: toDbMemo(updatedLocal),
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
        .channel(`memos_space_${spaceId || 'personal'}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'memos',
            filter: spaceId ? `space_id=eq.${spaceId}` : undefined,
          },
          (payload: any) => {
            get().fetchMemos(spaceId);
            if (payload.new && onUpdate) {
              onUpdate(mapDbMemo(payload.new));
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
