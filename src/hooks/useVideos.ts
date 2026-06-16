import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'sonner';

export interface Video {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: 'memes' | 'reactions' | 'standup' | 'parodies' | 'satire' | 'trending' | 'other';
  video_url: string;
  thumbnail_url: string | null;
  status: 'draft' | 'published' | 'archived';
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  profiles?: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
  is_liked?: boolean;
}

export function useVideos(options?: {
  userId?: string;
  category?: string;
  limit?: number;
  offset?: number;
}) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);

  // Extract stable references to prevent dependency array from changing
  const userId = options?.userId;
  const category = options?.category;
  const offset = options?.offset;

  useEffect(() => {
    fetchVideos();
  }, [userId, category, offset]);

  const fetchVideos = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('videos')
        .select(`
          *,
          profiles(username, full_name, avatar_url)
        `)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .range(options?.offset || 0, (options?.offset || 0) + (options?.limit || 9));

      if (options?.userId) {
        query = query.eq('user_id', options.userId);
      }

      if (options?.category && options.category !== 'all') {
        query = query.eq('category', options.category);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Fetch videos error:', error);
        toast.error(`Erro ao carregar vídeos: ${error.message}`);
        setVideos([]);
        return;
      }

      console.log('Videos fetched successfully:', data?.length || 0, 'videos');
      console.log('Filtering by userId:', options?.userId);
      if (data) {
        data.forEach((video: any) => {
          console.log(`Video: ${video.title}, user_id: ${video.user_id}, author: ${video.profiles?.full_name}`);
        });
      }

      // Check if user liked each video
      const { data: session } = await supabase.auth.getSession();
      if (session.session?.user && data && data.length > 0) {
        const videosWithLikes = await Promise.all(
          data.map(async (video: any) => {
            const { data: likeData } = await supabase
              .from('likes')
              .select('*')
              .eq('user_id', session.session!.user.id)
              .eq('video_id', video.id)
              .maybeSingle();

            return {
              ...video,
              is_liked: !!likeData,
            };
          })
        );
        setVideos(videosWithLikes);
      } else {
        setVideos(data || []);
      }

      setHasMore(data ? data.length === (options?.limit || 10) : false);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const getVideoById = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select(`
          *,
          profiles(username, full_name, avatar_url)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Vídeo não encontrado');

      // Check if user liked this video
      const { data: session } = await supabase.auth.getSession();
      let isLiked = false;
      if (session.session?.user) {
        const { data: likeData } = await supabase
          .from('likes')
          .select('*')
          .eq('user_id', session.session.user.id)
          .eq('video_id', id)
          .maybeSingle();
        isLiked = !!likeData;
      }

      return { success: true, video: { ...data, is_liked: isLiked } };
    } catch (error: any) {
      console.error('Error fetching video:', error);
      toast.error(error.message || 'Erro ao carregar vídeo');
      return { success: false, error };
    }
  };

  const createVideo = async (video: {
    title: string;
    description?: string;
    category: string;
    video_url: string;
    thumbnail_url?: string;
    status?: string;
  }) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('videos')
        .insert({
          ...video,
          user_id: session.session.user.id,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Vídeo publicado com sucesso!');
      await fetchVideos();
      return { success: true, video: data };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao publicar vídeo');
      return { success: false, error };
    }
  };

  const updateVideo = async (id: string, updates: Partial<Video>) => {
    try {
      const { error } = await supabase
        .from('videos')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast.success('Vídeo atualizado com sucesso!');
      await fetchVideos();
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar vídeo');
      return { success: false, error };
    }
  };

  const deleteVideo = async (id: string) => {
    try {
      const { error } = await supabase
        .from('videos')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Vídeo excluído com sucesso!');
      await fetchVideos();
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao excluir vídeo');
      return { success: false, error };
    }
  };

  const likeVideo = async (videoId: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase.from('likes').insert({
        user_id: session.session.user.id,
        video_id: videoId,
      });

      if (error) throw error;

      // Update local state instead of fetching all
      setVideos(videos.map(v => 
        v.id === videoId 
          ? { ...v, is_liked: true, likes_count: v.likes_count + 1 }
          : v
      ));
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao curtir vídeo');
      return { success: false, error };
    }
  };

  const unlikeVideo = async (videoId: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('user_id', session.session.user.id)
        .eq('video_id', videoId);

      if (error) throw error;

      // Update local state instead of fetching all
      setVideos(videos.map(v => 
        v.id === videoId 
          ? { ...v, is_liked: false, likes_count: Math.max(0, v.likes_count - 1) }
          : v
      ));
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao descurtir vídeo');
      return { success: false, error };
    }
  };

  const uploadVideo = async (file: File, onProgress?: (progress: number) => void) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${session.session.user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('videos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('videos').getPublicUrl(fileName);

      return { success: true, url: data.publicUrl };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao fazer upload do vídeo');
      return { success: false, error };
    }
  };

  const uploadThumbnail = async (file: File) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${session.session.user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('thumbnails')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('thumbnails').getPublicUrl(fileName);

      return { success: true, url: data.publicUrl };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao fazer upload da thumbnail');
      return { success: false, error };
    }
  };

  return {
    videos,
    loading,
    hasMore,
    fetchVideos,
    getVideoById,
    createVideo,
    updateVideo,
    deleteVideo,
    likeVideo,
    unlikeVideo,
    uploadVideo,
    uploadThumbnail,
  };
}
