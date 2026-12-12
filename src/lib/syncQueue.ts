import { supabase } from './supabase';
import { cacheKey, LOCAL_GUEST_ID, readJson, writeJson } from './storage';

export type SyncTable =
  | 'notes'
  | 'todos'
  | 'memos'
  | 'shopping_items'
  | 'wishlist_items'
  | 'uploads';

export interface SyncFilePayload {
  uri: string;
  type?: string;
  name?: string;
  bucket: 'uploads' | 'shopping' | 'wishlist';
}

export interface SyncOperation {
  id: string;
  table: SyncTable;
  action: 'upsert' | 'delete';
  spaceId: string | null;
  payload?: Record<string, any>;
  localFile?: SyncFilePayload;
  queuedAt: string;
}

const SYNC_QUEUE_KEY = '@ts_sync_queue_v1';
let flushing = false;
const listeners = new Set<(pendingCount: number) => void>();

export function subscribePendingSync(listener: (count: number) => void): () => void {
  listeners.add(listener);
  getPendingCount().then(listener);
  return () => listeners.delete(listener);
}

async function notifyListeners(queue: SyncOperation[]) {
  const count = queue.length;
  listeners.forEach((fn) => fn(count));
}

export async function getSyncQueue(): Promise<SyncOperation[]> {
  return readJson<SyncOperation[]>(SYNC_QUEUE_KEY, []);
}

export async function getPendingCount(): Promise<number> {
  const queue = await getSyncQueue();
  return queue.length;
}

export async function enqueueSync(op: SyncOperation): Promise<void> {
  const queue = await getSyncQueue();
  const idx = queue.findIndex((item) => item.table === op.table && item.id === op.id);

  if (idx >= 0) {
    const existing = queue[idx];
    if (op.action === 'delete') {
      queue[idx] = op;
    } else {
      queue[idx] = {
        ...existing,
        ...op,
        payload: { ...(existing.payload || {}), ...(op.payload || {}) },
        localFile: op.localFile ?? existing.localFile,
      };
    }
  } else {
    queue.push(op);
  }

  await writeJson(SYNC_QUEUE_KEY, queue);
  await notifyListeners(queue);
}

export async function uploadFileToSupabase(
  userId: string,
  file: SyncFilePayload
): Promise<string> {
  const fileExt = file.name?.split('.').pop() || 'jpg';
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`;
  const filePath = `${userId}/${fileName}`;

  const formData = new FormData();
  formData.append('file', {
    uri: file.uri,
    type: file.type || 'image/jpeg',
    name: file.name || `photo.${fileExt}`,
  } as any);

  const { error: uploadError } = await supabase.storage
    .from(file.bucket)
    .upload(filePath, formData);

  if (uploadError) throw uploadError;

  const {
    data: { publicUrl },
  } = supabase.storage.from(file.bucket).getPublicUrl(filePath);

  return publicUrl;
}

export async function flushSyncQueue(): Promise<{ synced: number; remaining: number }> {
  if (flushing) {
    const q = await getSyncQueue();
    return { synced: 0, remaining: q.length };
  }

  flushing = true;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const queue = await getSyncQueue();
    if (!session?.user || queue.length === 0) {
      return { synced: 0, remaining: queue.length };
    }

    const userId = session.user.id;
    const remaining: SyncOperation[] = [];
    let synced = 0;

    for (const op of queue) {
      try {
        if (op.action === 'delete') {
          const { error } = await supabase.from(op.table).delete().eq('id', op.id);
          if (error) throw error;
          synced++;
        } else {
          const payload: Record<string, any> = { ...(op.payload || {}), id: op.id };
          if (!payload.author_id || payload.author_id === LOCAL_GUEST_ID) {
            payload.author_id = userId;
          }
          if (payload.last_edited_by === LOCAL_GUEST_ID) {
            payload.last_edited_by = userId;
          }
          if (payload.completed_by === LOCAL_GUEST_ID) {
            payload.completed_by = userId;
          }

          if (op.localFile && !String(payload.image_url || '').startsWith('http')) {
            const publicUrl = await uploadFileToSupabase(userId, op.localFile);
            payload.image_url = publicUrl;
          }

          const { error } = await supabase.from(op.table).upsert(payload, { onConflict: 'id' });
          if (error) throw error;
          synced++;
        }
      } catch (err) {
        console.warn(`Sync deferred for ${op.table}:${op.id}`, err);
        remaining.push(op);
      }
    }

    await writeJson(SYNC_QUEUE_KEY, remaining);
    await notifyListeners(remaining);
    return { synced, remaining: remaining.length };
  } finally {
    flushing = false;
  }
}

export async function adoptGuestPersonalData(userId: string): Promise<void> {
  const tables: { table: SyncTable; cacheName: string; toRow: (item: any) => Record<string, any> }[] = [
    {
      table: 'notes',
      cacheName: 'notes',
      toRow: (n) => ({
        id: n.id,
        space_id: null,
        author_id: userId,
        title: n.title,
        content: n.content || '',
        category: n.category || 'Personal',
        emoji: n.emoji || null,
        is_pinned: Boolean(n.isPinned),
        last_edited_by: userId,
      }),
    },
    {
      table: 'todos',
      cacheName: 'todos',
      toRow: (t) => ({
        id: t.id,
        space_id: null,
        author_id: userId,
        title: t.title,
        description: t.description || null,
        completed: Boolean(t.completed),
        due_date: t.dueDate || null,
        due_time: t.dueTime || null,
        reminder_time: t.reminderTime || null,
        priority: t.priority || 'Medium',
        category: t.category || null,
        completed_by: t.completed ? userId : null,
        completed_at: t.completedAt || null,
      }),
    },
    {
      table: 'memos',
      cacheName: 'memos',
      toRow: (m) => ({
        id: m.id,
        space_id: null,
        author_id: userId,
        content: m.content,
        reactions: m.reactions || {},
      }),
    },
    {
      table: 'shopping_items',
      cacheName: 'shopping_items',
      toRow: (s) => ({
        id: s.id,
        space_id: null,
        author_id: userId,
        name: s.name,
        quantity: s.quantity || 1,
        unit: s.unit || 'pcs',
        checked: Boolean(s.checked),
        category: s.category || 'Other',
        notes: s.notes || null,
        image_url: s.imageUrl || null,
      }),
    },
    {
      table: 'wishlist_items',
      cacheName: 'wishlist_items',
      toRow: (w) => ({
        id: w.id,
        space_id: null,
        author_id: userId,
        title: w.title,
        image_url: w.imageUrl || null,
        price: w.price ?? null,
        url: w.url || null,
        description: w.description || null,
        category: w.category || 'Other',
        favorited: Boolean(w.favorited),
        purchased: Boolean(w.purchased),
      }),
    },
    {
      table: 'uploads',
      cacheName: 'uploads',
      toRow: (u) => ({
        id: u.id,
        space_id: null,
        author_id: userId,
        title: u.title,
        description: u.description || null,
        category: u.category || 'Other',
        image_url: u.imageUrl,
        favorited: Boolean(u.favorited),
      }),
    },
  ];

  for (const cfg of tables) {
    const key = cacheKey(cfg.cacheName, null);
    const items = await readJson<any[]>(key, []);
    let changed = false;

    for (const item of items) {
      if (item.authorId === LOCAL_GUEST_ID) {
        item.authorId = userId;
        item.pendingSync = true;
        changed = true;
        const localFile =
          (cfg.table === 'uploads' || cfg.table === 'shopping_items' || cfg.table === 'wishlist_items') &&
          item.imageUrl &&
          !String(item.imageUrl).startsWith('http')
            ? {
                uri: item.imageUrl,
                type: 'image/jpeg',
                name: 'photo.jpg',
                bucket: (cfg.table === 'uploads' ? 'uploads' : cfg.table === 'shopping_items' ? 'shopping' : 'wishlist') as
                  | 'uploads'
                  | 'shopping'
                  | 'wishlist',
              }
            : undefined;

        await enqueueSync({
          id: item.id,
          table: cfg.table,
          action: 'upsert',
          spaceId: null,
          payload: cfg.toRow(item),
          localFile,
          queuedAt: new Date().toISOString(),
        });
      }
    }

    if (changed) {
      await writeJson(key, items);
    }
  }
}
