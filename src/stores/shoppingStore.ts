import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { ShoppingItem } from '../types';

interface ShoppingState {
  items: ShoppingItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (spaceId: string | null) => Promise<void>;
  addItem: (data: Partial<ShoppingItem>, file?: { uri: string; type?: string; name?: string }) => Promise<ShoppingItem | null>;
  updateItem: (id: string, data: Partial<ShoppingItem>, file?: { uri: string; type?: string; name?: string }) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null) => () => void;
}

export const useShoppingStore = create<ShoppingState>((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchItems: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('shopping_items')
        .select(`*, author:users!author_id(*)`);

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const list = (data || []).map((i: any) => ({
        ...i,
        id: i.id,
        authorId: i.author_id,
        spaceId: i.space_id,
        imageUrl: i.image_url,
        created: i.created_at,
        updated: i.updated_at,
      }));

      set({ items: list as any, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load items', loading: false });
    }
  },

  addItem: async (data, file) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      let imageUrl = data.imageUrl || '';

      if (file) {
        const fileExt = file.name?.split('.').pop() || 'jpg';
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;
        const formData = new FormData();
        formData.append('file', file as any);

        const { error: uploadError } = await supabase.storage
          .from('shopping')
          .upload(filePath, formData);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('shopping')
          .getPublicUrl(filePath);
        
        imageUrl = publicUrl;
      }

      const { data: newItem, error } = await supabase
        .from('shopping_items')
        .insert({
          name: data.name,
          quantity: data.quantity,
          checked: data.checked,
          category: data.category,
          notes: data.notes,
          image_url: imageUrl,
          space_id: data.spaceId || null,
          author_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      
      const record = {
        ...newItem,
        id: newItem.id,
        authorId: newItem.author_id,
        spaceId: newItem.space_id,
        imageUrl: newItem.image_url,
        created: newItem.created_at,
      } as any;

      set((s) => ({ items: [record, ...s.items] }));
      return record;
    } catch (err) {
      console.error('Add item error:', err);
      return null;
    }
  },

  updateItem: async (id, data, file) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let updateData = { ...data };

      if (file) {
        const fileExt = file.name?.split('.').pop() || 'jpg';
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;
        const formData = new FormData();
        formData.append('file', file as any);

        const { error: uploadError } = await supabase.storage
          .from('shopping')
          .upload(filePath, formData);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('shopping')
          .getPublicUrl(filePath);
        
        (updateData as any).image_url = publicUrl;
      }

      const { data: updated, error } = await supabase
        .from('shopping_items')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      const updatedRecord = {
        ...updated,
        id: updated.id,
        authorId: updated.author_id,
        spaceId: updated.space_id,
        imageUrl: updated.image_url,
        created: updated.created_at,
      } as any;

      set((s) => ({ items: s.items.map((i) => (i.id === id ? updatedRecord : i)) }));
    } catch (err) {
      console.error('Update item error:', err);
    }
  },

  deleteItem: async (id) => {
    await supabase.from('shopping_items').delete().eq('id', id);
    set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
  },

  subscribe: (spaceId) => {
    const channel = supabase
      .channel(`shopping_space_${spaceId || 'personal'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shopping_items',
          filter: spaceId ? `space_id=eq.${spaceId}` : `space_id=is.null`,
        },
        (payload: any) => {
          get().fetchItems(spaceId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
}));
