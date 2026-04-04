import { supabase } from '@/integrations/supabase/client';
import type { AppRole, UserProfile } from '@/types/auth';

export const authService = {
  async signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? new Error(error.message) : null };
  },

  async signOut() {
    await supabase.auth.signOut();
  },

  async getSession() {
    return supabase.auth.getSession();
  },

  onAuthStateChange(callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) {
    return supabase.auth.onAuthStateChange(callback);
  },

  async fetchProfile(userId: string): Promise<{ profile: UserProfile | null; role: AppRole | null }> {
    const [profileRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('user_roles').select('role').eq('user_id', userId).single(),
    ]);

    return {
      profile: profileRes.data || null,
      role: (roleRes.data?.role as AppRole) || null,
    };
  },
};
