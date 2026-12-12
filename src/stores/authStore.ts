import { AppState } from 'react-native';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { readJson, writeJson } from '../lib/storage';
import { adoptGuestPersonalData, flushSyncQueue, getPendingCount, subscribePendingSync } from '../lib/syncQueue';
import type { Space, SpaceType, User } from '../types';

const AUTH_CACHE_KEY = '@ts_auth_cache_v1';

interface CachedAuth {
  user: User | null;
  mySpaces: Space[];
  activeSpaceId: string | null;
}

interface AuthState {
  user: User | null;
  isGuest: boolean;
  space: Space | null;
  mySpaces: Space[];
  activeSpaceId: string | null;
  inviteCode: string | null;
  isLoaded: boolean;
  pendingSyncCount: number;
  setUser: (user: User | null) => void;
  setActiveSpace: (spaceId: string | null) => Promise<void>;
  loadAuth: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  createSpace: (name: string, type: SpaceType) => Promise<Space>;
  joinSpaceByCode: (code: string) => Promise<Space>;
  leaveSpace: (spaceId: string) => Promise<void>;
  syncNow: () => Promise<{ synced: number; remaining: number }>;
}

function mapDbUser(row: any): User {
  return {
    id: row.id,
    email: row.email || '',
    name: row.name ?? '',
    avatar: row.avatar_url || undefined,
    spaceId: row.space_id ?? null,
    created: row.created_at || new Date().toISOString(),
    updated: row.updated_at || new Date().toISOString(),
  };
}

function mapDbSpace(row: any, members?: User[]): Space {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.invite_code,
    ownerId: row.owner_id,
    type: (row.type || 'Other') as SpaceType,
    createdAt: row.created_at || new Date().toISOString(),
    members: members || [],
  };
}

async function fetchUserSpaces(userId: string): Promise<Space[]> {
  const spaceMap = new Map<string, any>();

  const [{ data: memberRows }, { data: ownedRows }] = await Promise.all([
    supabase.from('space_members').select('space_id, spaces(*)').eq('user_id', userId),
    supabase.from('spaces').select('*').eq('owner_id', userId),
  ]);

  (memberRows || []).forEach((r: any) => {
    if (r.spaces) spaceMap.set(r.spaces.id, r.spaces);
  });
  (ownedRows || []).forEach((s: any) => {
    spaceMap.set(s.id, s);
  });

  const spaceIds = Array.from(spaceMap.keys());
  if (spaceIds.length === 0) return [];

  const { data: allMemberRows } = await supabase
    .from('space_members')
    .select('space_id, user:users(*)')
    .in('space_id', spaceIds);

  const membersBySpace = new Map<string, User[]>();
  (allMemberRows || []).forEach((row: any) => {
    if (!row.user) return;
    const list = membersBySpace.get(row.space_id) || [];
    list.push(mapDbUser(row.user));
    membersBySpace.set(row.space_id, list);
  });

  return Array.from(spaceMap.values()).map((s) =>
    mapDbSpace(s, membersBySpace.get(s.id) || [])
  );
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isGuest: true,
  space: null,
  mySpaces: [],
  activeSpaceId: null,
  inviteCode: null,
  isLoaded: false,
  pendingSyncCount: 0,

  setUser: (user) => set({ user, isGuest: !user }),

  setActiveSpace: async (spaceId) => {
    const { user, mySpaces } = get();
    const space = spaceId ? mySpaces.find((s) => s.id === spaceId) ?? null : null;
    const inviteCode = space?.inviteCode ?? null;

    set({ activeSpaceId: spaceId, space, inviteCode });
    await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
      user,
      mySpaces,
      activeSpaceId: spaceId,
    });

    if (user && spaceId) {
      try {
        await supabase.from('users').update({ space_id: spaceId }).eq('id', user.id);
      } catch (err) {
        console.warn('Offline: active space saved locally', err);
      }
    } else if (user) {
      try {
        await supabase.from('users').update({ space_id: null }).eq('id', user.id);
      } catch (err) {
        console.warn('Offline: personal space saved locally', err);
      }
    }
  },

  loadAuth: async () => {
    const cached = await readJson<CachedAuth>(AUTH_CACHE_KEY, {
      user: null,
      mySpaces: [],
      activeSpaceId: null,
    });

    if (cached.user) {
      const cachedSpace = cached.activeSpaceId
        ? cached.mySpaces.find((s) => s.id === cached.activeSpaceId) ?? null
        : null;
      set({
        user: cached.user,
        isGuest: false,
        mySpaces: cached.mySpaces,
        activeSpaceId: cachedSpace ? cached.activeSpaceId : null,
        space: cachedSpace,
        inviteCode: cachedSpace?.inviteCode ?? null,
        isLoaded: true,
      });
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        set({
          user: null,
          isGuest: true,
          space: null,
          mySpaces: [],
          activeSpaceId: null,
          inviteCode: null,
          isLoaded: true,
        });
        await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
          user: null,
          mySpaces: [],
          activeSpaceId: null,
        });
        return;
      }

      const authUser = session.user;
      await adoptGuestPersonalData(authUser.id);
      await flushSyncQueue();

      let { data: userRecord } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!userRecord) {
        const { data: inserted } = await supabase
          .from('users')
          .upsert({
            id: authUser.id,
            email: authUser.email || '',
            name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User',
          })
          .select()
          .single();
        userRecord = inserted;
      }

      const u: User = userRecord
        ? mapDbUser(userRecord)
        : {
            id: authUser.id,
            email: authUser.email || '',
            name: authUser.user_metadata?.full_name || 'User',
            spaceId: null,
            created: authUser.created_at,
            updated: authUser.created_at,
          };

      const mySpaces = await fetchUserSpaces(u.id);
      const preferredId = get().activeSpaceId ?? u.spaceId ?? null;
      const activeSpace = preferredId ? mySpaces.find((s) => s.id === preferredId) ?? null : null;
      const activeSpaceId = activeSpace ? activeSpace.id : null;

      set({
        user: u,
        isGuest: false,
        space: activeSpace,
        mySpaces,
        activeSpaceId,
        inviteCode: activeSpace?.inviteCode ?? null,
        isLoaded: true,
      });

      await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
        user: u,
        mySpaces,
        activeSpaceId,
      });
    } catch (e) {
      console.warn('loadAuth offline fallback:', e);
      if (!get().isLoaded) {
        set({
          user: cached.user,
          isGuest: !cached.user,
          mySpaces: cached.mySpaces,
          activeSpaceId: cached.user ? cached.activeSpaceId : null,
          space:
            cached.user && cached.activeSpaceId
              ? cached.mySpaces.find((s) => s.id === cached.activeSpaceId) ?? null
              : null,
          isLoaded: true,
        });
      }
    } finally {
      const count = await getPendingCount();
      set({ pendingSyncCount: count });
    }
  },

  refreshAuth: async () => {
    await get().loadAuth();
  },

  logout: async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out offline:', err);
    }
    await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
      user: null,
      mySpaces: [],
      activeSpaceId: null,
    });
    set({
      user: null,
      isGuest: true,
      space: null,
      mySpaces: [],
      activeSpaceId: null,
      inviteCode: null,
    });
  },

  updateProfile: async (name: string) => {
    const trimmed = name.trim();
    const current = get().user;
    if (!trimmed) return;
    if (current) {
      const updatedUser = { ...current, name: trimmed, updated: new Date().toISOString() };
      set({ user: updatedUser });
      await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
        user: updatedUser,
        mySpaces: get().mySpaces,
        activeSpaceId: get().activeSpaceId,
      });
      await supabase.from('users').update({ name: trimmed }).eq('id', current.id);
    }
  },

  createSpace: async (name: string, type: SpaceType) => {
    const user = get().user;
    if (!user) throw new Error('Sign in required to create a shared space');
    const inviteCode = Math.floor(100000 + Math.random() * 900000).toString();

    const { data: spaceRow, error: spaceError } = await supabase
      .from('spaces')
      .insert({
        name: name.trim(),
        invite_code: inviteCode,
        owner_id: user.id,
        type,
      })
      .select()
      .single();

    if (spaceError) throw spaceError;

    await supabase.from('space_members').upsert({
      space_id: spaceRow.id,
      user_id: user.id,
      role: 'owner',
    });

    await supabase.from('users').update({ space_id: spaceRow.id }).eq('id', user.id);

    const created = mapDbSpace(spaceRow, [user]);
    const mySpaces = [...get().mySpaces, created];
    set({
      mySpaces,
      activeSpaceId: created.id,
      space: created,
      inviteCode: created.inviteCode,
    });
    await writeJson<CachedAuth>(AUTH_CACHE_KEY, {
      user,
      mySpaces,
      activeSpaceId: created.id,
    });
    return created;
  },

  joinSpaceByCode: async (code: string) => {
    const user = get().user;
    if (!user) throw new Error('Sign in required to join a shared space');

    const { data: spaceRow, error } = await supabase.rpc('join_space_by_code', {
      code: code.trim(),
    });

    if (error || !spaceRow) {
      throw new Error(error?.message || 'Invalid or expired invite code');
    }

    await get().refreshAuth();
    const joined = get().mySpaces.find((s) => s.id === spaceRow.id) ?? mapDbSpace(spaceRow, [user]);
    await get().setActiveSpace(joined.id);
    return joined;
  },

  leaveSpace: async (spaceId: string) => {
    const user = get().user;
    if (!user) return;
    await supabase.from('space_members').delete().eq('space_id', spaceId).eq('user_id', user.id);
    const remaining = get().mySpaces.filter((s) => s.id !== spaceId);
    const nextActive = get().activeSpaceId === spaceId ? null : get().activeSpaceId;
    const nextSpace = nextActive ? remaining.find((s) => s.id === nextActive) ?? null : null;
    set({
      mySpaces: remaining,
      activeSpaceId: nextActive,
      space: nextSpace,
      inviteCode: nextSpace?.inviteCode ?? null,
    });
    await supabase.from('users').update({ space_id: nextActive }).eq('id', user.id);
  },

  syncNow: async () => {
    const res = await flushSyncQueue();
    set({ pendingSyncCount: res.remaining });
    return res;
  },
}));

subscribePendingSync((count) => {
  useAuthStore.setState({ pendingSyncCount: count });
});

supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
    useAuthStore.getState().loadAuth();
  } else if (event === 'SIGNED_OUT') {
    useAuthStore.setState({
      user: null,
      isGuest: true,
      space: null,
      mySpaces: [],
      activeSpaceId: null,
      inviteCode: null,
    });
  }
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    flushSyncQueue().then((res) => {
      useAuthStore.setState({ pendingSyncCount: res.remaining });
    });
  }
});
