import { create } from 'zustand';
import { pb } from '../lib/pocketbase';
import type { Upload } from '../types';

interface UploadsState {
  uploads: Upload[];
  loading: boolean;
  error: string | null;
  fetchUploads: (spaceId: string) => Promise<void>;
  addUpload: (data: Partial<Upload>, file: { uri: string; type?: string; name?: string } | File | Blob) => Promise<Upload>;
  updateUpload: (id: string, data: Partial<Upload>) => Promise<void>;
  deleteUpload: (id: string) => Promise<void>;
  subscribe: (spaceId: string) => () => void;
}

export const useUploadsStore = create<UploadsState>((set, get) => ({
  uploads: [],
  loading: false,
  error: null,

  fetchUploads: async (spaceId) => {
    set({ loading: true, error: null });
    try {
      const userId = pb.authStore.model?.id;
      const filter = spaceId
        ? `spaceId = "${spaceId}"`
        : `spaceId = "" && (authorId = "${userId}" || sharedWith ~ "${userId}")`;

      const list = await pb.collection('uploads').getFullList<Upload>({
        filter,
        sort: '-created',
        expand: 'authorId,sharedWith',
      });
      set({ uploads: list, loading: false });
    } catch (e: any) {
      set({ error: e?.message ?? 'Failed to load uploads', loading: false });
    }
  },

  addUpload: async (data, file) => {
    const formData = new FormData();
    formData.append('spaceId', data.spaceId!);
    formData.append('title', data.title!);
    formData.append('category', data.category!);
    formData.append('authorId', data.authorId!);
    if (data.description) formData.append('description', data.description);
    if (typeof file === 'object' && 'uri' in file) {
      formData.append('image', file as any);
    } else {
      formData.append('image', file);
    }
    const record = await pb.collection('uploads').create<Upload>(formData as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ uploads: [record, ...s.uploads] }));
    return record;
  },

  updateUpload: async (id, data) => {
    const updated = await pb.collection('uploads').update<Upload>(id, data as any, {
      expand: 'authorId,sharedWith',
    });
    set((s) => ({ uploads: s.uploads.map((u) => (u.id === id ? { ...u, ...updated } : u)) }));
  },

  deleteUpload: async (id) => {
    await pb.collection('uploads').delete(id);
    set((s) => ({ uploads: s.uploads.filter((u) => u.id !== id) }));
  },

  subscribe: (spaceId) => {
    const userId = pb.authStore.model?.id;
    const unsubPromise = pb.collection('uploads').subscribe('*', (e) => {
      const isRelevant = spaceId
        ? e.record.spaceId === spaceId
        : e.record.spaceId === "" && (e.record.authorId === userId || e.record.sharedWith?.includes(userId));

      if (isRelevant) {
        get().fetchUploads(spaceId);
      }
    });
    return () => { unsubPromise.then(unsub => unsub()); };
  },
}));
