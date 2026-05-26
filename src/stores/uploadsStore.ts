import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Upload } from '../types';

interface UploadsState {
  uploads: Upload[];
  loading: boolean;
  error: string | null;
  fetchUploads: (spaceId: string | null) => Promise<void>;
  addUpload: (data: Partial<Upload>, file: { uri: string; type?: string; name?: string }) => Promise<Upload | null>;
  updateUpload: (id: string, data: Partial<Upload>) => Promise<void>;
  deleteUpload: (id: string) => Promise<void>;
  subscribe: (spaceId: string | null) => () => void;
}

export const useUploadsStore = create<UploadsState>((set, get) => ({
  uploads: [],
  loading: false,
  error: null,

  fetchUploads: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('uploads')
        .select(`*, author:users!author_id(*)`);

      if (spaceId) {
        query = query.eq('space_id', spaceId);
      } else {
        query = query.eq('author_id', user.id).is('space_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const list = (data || []).map((u: any) => ({
        ...u,
        id: u.id,
        authorId: u.author_id,
        spaceId: u.space_id,
        imageUrl: u.image_url,
        created: u.created_at,
      }));

      set({ uploads: list as any, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load uploads', loading: false });
    }
  },

  addUpload: async (data, file) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const fileExt = file.name?.split('.').pop() || 'jpg';
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const formData = new FormData();
      formData.append('file', file as any);

      const { error: uploadError } = await supabase.storage
        .from('uploads')
        .upload(filePath, formData);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('uploads')
        .getPublicUrl(filePath);

      const { data: newUpload, error: insertError } = await supabase
        .from('uploads')
        .insert({
          title: data.title,
          category: data.category,
          image_url: publicUrl,
          space_id: data.spaceId || null,
          author_id: user.id,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      
      const record = {
        ...newUpload,
        id: newUpload.id,
        authorId: newUpload.author_id,
        spaceId: newUpload.space_id,
        imageUrl: newUpload.image_url,
        created: newUpload.created_at,
      } as any;

      set((s) => ({ uploads: [record, ...s.uploads] }));
      return record;
    } catch (err) {
      console.error('Add upload error:', err);
      return null;
    }
  },

  updateUpload: async (id, data) => {
    try {
      const { data: updated, error } = await supabase
        .from('uploads')
        .update(data)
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

      set((s) => ({ uploads: s.uploads.map((u) => (u.id === id ? updatedRecord : u)) }));
    } catch (err) {
      console.error('Update upload error:', err);
    }
  },

  deleteUpload: async (id) => {
    await supabase.from('uploads').delete().eq('id', id);
    set((s) => ({ uploads: s.uploads.filter((u) => u.id !== id) }));
  },

  subscribe: (spaceId) => {
    const channel = supabase
      .channel(`uploads_space_${spaceId || 'personal'}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'uploads',
          filter: spaceId ? `space_id=eq.${spaceId}` : `space_id=is.null`,
        },
        () => {
          get().fetchUploads(spaceId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
}));

