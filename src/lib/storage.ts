import AsyncStorage from '@react-native-async-storage/async-storage';

export const LOCAL_GUEST_ID = 'local-guest';

export function generateUUID(): string {
  const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
  if (g.crypto?.randomUUID) {
    return g.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function cacheKey(entity: string, spaceId: string | null): string {
  return `@ts_cache_${entity}_${spaceId || 'personal'}`;
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('AsyncStorage write failed:', key, err);
  }
}

export function isOfflineOrNetworkError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('failed to fetch') ||
    msg.includes('offline') ||
    msg.includes('connection')
  );
}
