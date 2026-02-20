import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pb } from '../lib/pocketbase';
import type { User, Space } from '../types';

const AUTH_STORAGE_KEY = 'couples_app_auth';

interface AuthState {
  user: User | null;
  space: Space | null;
  mySpaces: Space[];
  activeSpaceId: string | null;
  inviteCode: string | null;
  isLoaded: boolean;
  setUser: (user: User | null) => void;
  setActiveSpace: (spaceId: string | null) => Promise<void>;
  loadAuth: () => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  space: null,
  mySpaces: [],
  activeSpaceId: null,
  inviteCode: null,
  isLoaded: false,

  setUser: (user) => set({ user }),
  setActiveSpace: async (spaceId) => {
    let space: Space | null = null;
    let inviteCode: string | null = null;
    if (spaceId) {
      try {
        const record = await pb.collection('spaces').getOne(spaceId, { expand: 'members' });
        space = record as any;
        inviteCode = record.inviteCode;
      } catch (err) {
        console.error('Failed to set active space:', err);
      }
    }
    set({ activeSpaceId: spaceId, space, inviteCode });
  },

  loadAuth: async () => {
    try {
      const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        try {
          const data = JSON.parse(raw);
          if (data?.token) pb.authStore.save(data.token, data.model ?? null);
        } catch {
          if (raw.startsWith('ey')) pb.authStore.save(raw, null);
        }
      }
      if (pb.authStore.isValid) {
        const userId = pb.authStore.model?.id;
        const userRecord = userId ? await pb.collection('users').getOne(userId) : null;
        const u: User | null = userRecord
          ? {
            id: userRecord.id,
            email: userRecord.email,
            name: userRecord.name ?? '',
            avatar: userRecord.avatar,
            spaceId: userRecord.spaceId,
            created: userRecord.created,
            updated: userRecord.updated,
          }
          : null;

        if (!u) {
          set({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null, isLoaded: true });
          return;
        }

        let mySpaces: Space[] = [];
        try {
          mySpaces = await pb.collection('spaces').getFullList({
            filter: `members ~ "${u.id}" || owner = "${u.id}"`,
            expand: 'members',
          }) as any;
        } catch (err) {
          console.error('Failed to load spaces list:', err);
        }

        // Default to the space listed on the user record, or null (Personal)
        const activeSpaceId = u.spaceId ?? null;
        const space = activeSpaceId ? mySpaces.find(s => s.id === activeSpaceId) ?? null : null;
        const inviteCode = space?.inviteCode ?? null;

        set({
          user: u,
          space,
          mySpaces,
          activeSpaceId,
          inviteCode,
          isLoaded: true,
        });
      } else {
        set({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null, isLoaded: true });
      }
    } catch (e) {
      console.error('loadAuth error:', e);
      set({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null, isLoaded: true });
    }
  },

  logout: async () => {
    pb.authStore.clear();
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    set({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null });
  },

  refreshAuth: async () => {
    const userId = pb.authStore.model?.id;
    if (!userId) return;
    try {
      const userRecord = await pb.collection('users').getOne(userId);
      const u: User = {
        id: userRecord.id,
        email: userRecord.email,
        name: userRecord.name ?? '',
        avatar: userRecord.avatar,
        spaceId: userRecord.spaceId,
        created: userRecord.created,
        updated: userRecord.updated,
      };

      let mySpaces: Space[] = [];
      try {
        mySpaces = await pb.collection('spaces').getFullList({
          filter: `members ~ "${u.id}" || owner = "${u.id}"`,
          expand: 'members',
        }) as any;
      } catch (err) {
        console.error('Failed to refresh spaces list:', err);
      }

      const activeSpaceId = get().activeSpaceId || u.spaceId || null;
      const space = activeSpaceId ? mySpaces.find(s => s.id === activeSpaceId) ?? null : null;
      const inviteCode = space?.inviteCode ?? null;

      set({ user: u, space, mySpaces, activeSpaceId, inviteCode, isLoaded: true });
    } catch (e) {
      console.error('refreshAuth error:', e);
    }
  },
}));

pb.authStore.onChange((token, model) => {
  AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, model: model ?? null }));
});
