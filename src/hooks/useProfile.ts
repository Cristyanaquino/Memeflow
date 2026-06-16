import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'sonner';

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  humor_style: 'memes' | 'reactions' | 'standup' | 'parodies' | 'satire' | 'other';
  created_at: string;
  updated_at: string;
  followers_count?: number;
  following_count?: number;
  videos_count?: number;
  is_following?: boolean;
}

export function useProfile(userId?: string) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchProfile(userId);
    } else {
      setLoading(false);
    }
  }, [userId]);

  const fetchProfile = async (id: string) => {
    try {
      setLoading(true);

      // Get profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (profileError) throw profileError;

      // Get followers count
      const { count: followersCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', id);

      // Get following count
      const { count: followingCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', id);

      // Get videos count
      const { count: videosCount } = await supabase
        .from('videos')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', id)
        .eq('status', 'published');

      // Check if current user is following
      const { data: session } = await supabase.auth.getSession();
      let isFollowing = false;
      if (session.session?.user && session.session.user.id !== id) {
        const { data: followData } = await supabase
          .from('follows')
          .select('*')
          .eq('follower_id', session.session.user.id)
          .eq('following_id', id)
          .single();
        isFollowing = !!followData;
      }

      setProfile({
        ...profileData,
        followers_count: followersCount || 0,
        following_count: followingCount || 0,
        videos_count: videosCount || 0,
        is_following: isFollowing,
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', session.session.user.id);

      if (error) throw error;

      toast.success('Perfil atualizado com sucesso!');
      await fetchProfile(session.session.user.id);
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar perfil');
      return { success: false, error };
    }
  };

  const followUser = async (targetUserId: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase.from('follows').insert({
        follower_id: session.session.user.id,
        following_id: targetUserId,
      });

      if (error) throw error;

      toast.success('Seguindo usuário!');
      await fetchProfile(targetUserId);
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao seguir usuário');
      return { success: false, error };
    }
  };

  const unfollowUser = async (targetUserId: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', session.session.user.id)
        .eq('following_id', targetUserId);

      if (error) throw error;

      toast.success('Deixou de seguir usuário!');
      await fetchProfile(targetUserId);
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao deixar de seguir usuário');
      return { success: false, error };
    }
  };

  const uploadAvatar = async (file: File) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${session.session.user.id}/${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);

      return { success: true, url: data.publicUrl };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao fazer upload do avatar');
      return { success: false, error };
    }
  };

  return {
    profile,
    loading,
    fetchProfile,
    updateProfile,
    followUser,
    unfollowUser,
    uploadAvatar,
  };
}
