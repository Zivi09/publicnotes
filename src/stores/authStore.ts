import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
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
    const { data: { user } } = await supabase.auth.getUser();
    
    if (spaceId) {
      try {
        const { data: spaceData, error } = await supabase
          .from('spaces')
          .select(`*, members:space_members(user_id)`)
          .eq('id', spaceId)
          .single();
        
        if (error) throw error;
        
        space = spaceData as any;
        inviteCode = spaceData.invite_code;
        
        if (user) {
          await supabase
            .from('users')
            .update({ space_id: spaceId })
            .eq('id', user.id);
        }
      } catch (err) {
        console.error('Failed to set active space:', err);
      }
    } else if (user) {
      try {
        await supabase
          .from('users')
          .update({ space_id: null })
          .eq('id', user.id);
      } catch (err) {
        console.error('Failed to clear active space:', err);
      }
    }
    set({ activeSpaceId: spaceId, space, inviteCode });
  },

  loadAuth: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const userId = session.user.id;
        const { data: userRecord, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', userId)
          .single();
        
        if (error || !userRecord) {
          // Fallback if profile record is missing (but auth is successful)
          const fallbackUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.full_name || '',
            created: session.user.created_at,
            updated: session.user.created_at,
          };
          set({ user: fallbackUser, isLoaded: true });
          return;
        }

        const u: User = {
          id: userRecord.id,
          email: userRecord.email,
          name: userRecord.name ?? '',
          avatar: userRecord.avatar_url,
          spaceId: userRecord.space_id,
          created: userRecord.created_at,
          updated: userRecord.updated_at,
        };

        let mySpaces: Space[] = [];
        try {
          const { data: spacesData } = await supabase
            .from('spaces')
            .select(`*, members:space_members(user_id)`)
            .or(`owner_id.eq.${u.id}`); // This is simplified, real check uses RLS or join
          
          mySpaces = spacesData as any || [];
        } catch (err) {
          console.error('Failed to load spaces list:', err);
        }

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
    await supabase.auth.signOut();
    set({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null });
  },

  refreshAuth: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    try {
      const { data: userRecord } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (!userRecord) {
        const fallbackUser: User = {
          id: user.id,
          email: user.email || '',
          name: user.user_metadata?.full_name || '',
          created: user.created_at,
          updated: user.created_at,
        };
        set({ user: fallbackUser, isLoaded: true });
        return;
      }

      const u: User = {
        id: userRecord.id,
        email: userRecord.email,
        name: userRecord.name ?? '',
        avatar: userRecord.avatar_url,
        spaceId: userRecord.space_id,
        created: userRecord.created_at,
        updated: userRecord.updated_at,
      };

      let mySpaces: Space[] = [];
      try {
        const { data: spacesData } = await supabase
          .from('spaces')
          .select(`*, members:space_members(user_id)`)
          .or(`owner_id.eq.${u.id}`);
        
        mySpaces = spacesData as any || [];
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

supabase.auth.onAuthStateChange(async (event, session) => {
  if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
    useAuthStore.getState().loadAuth();
  } else if (event === 'SIGNED_OUT') {
    useAuthStore.setState({ user: null, space: null, mySpaces: [], activeSpaceId: null, inviteCode: null });
  }
});

