import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Memo } from '../types';

interface MemosState {
  memos: Memo[];
  loading: boolean;
  error: string | null;
  fetchMemos: (spaceId: string | null) => Promise<void>;
  addMemo: (data: Partial<Memo>) => Promise<Memo | null>;
  deleteMemo: (id: string) => Promise<void>;
  addReaction: (id: string, userId: string, emoji: string) => Promise<void>;
  subscribe: (spaceId: string | null, onUpdate: (memo: Memo) => void) => () => void;
}

export const useMemosStore = create<MemosState>((set, get) => ({
  memos: [],
  loading: false,
  error: null,

  fetchMemos: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('memos')
        .select(`*, author:users!author_id(*)`);

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: true });
      
      if (error) throw error;
      
      const list = (data || []).map((m: any) => ({
        ...m,
        id: m.id,
        content: m.content,
        authorId: m.author_id,
        spaceId: m.space_id,
        reactions: m.reactions || [],
        created: m.created_at,
      }));

      set({ memos: list as any, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load memos', loading: false });
    }
  },

  addMemo: async (data) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: newMemo, error } = await supabase
        .from('memos')
        .insert({
          content: data.content,
          space_id: data.spaceId || null,
          author_id: user.id,
          reactions: {},
        })
        .select()
        .single();

      if (error) throw error;
      
      const record = {
        ...newMemo,
        id: newMemo.id,
        authorId: newMemo.author_id,
        spaceId: newMemo.space_id,
        created: newMemo.created_at,
      } as any;

      set((s) => ({ memos: [...s.memos, record] }));
      return record;
    } catch (err) {
      console.error('Add memo error:', err);
      return null;
    }
  },

  deleteMemo: async (id) => {
    await supabase.from('memos').delete().eq('id', id);
    set((s) => ({ memos: s.memos.filter((m) => m.id !== id) }));
  },

  addReaction: async (id, userId, emoji) => {
    const memo = get().memos.find((m) => m.id === id);
    if (!memo) return;
    
    // In Supabase we store reactions as JSONB
    const reactions = { ...(memo.reactions as any) };
    reactions[userId] = emoji;

    const { data: updated, error } = await supabase
      .from('memos')
      .update({ reactions })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update reaction error:', error);
      return;
    }

    const updatedMemo = {
      ...updated,
      id: updated.id,
      authorId: updated.author_id,
      spaceId: updated.space_id,
      created: updated.created_at,
    } as any;

    set((s) => ({ memos: s.memos.map((m) => (m.id === id ? updatedMemo : m)) }));
  },

  subscribe: (spaceId, onUpdate) => {
    const channel = supabase
      .channel(`memos_space_${spaceId || 'personal'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'memos',
          filter: spaceId ? `space_id=eq.${spaceId}` : `space_id=is.null`,
        },
        (payload: { new: any, old: any, eventType: string }) => {
          get().fetchMemos(spaceId);
          if (payload.new) {
            onUpdate(payload.new as any);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
}));

