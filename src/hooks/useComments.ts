import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'sonner';

export interface Comment {
  id: string;
  user_id: string;
  video_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
}

export function useComments(videoId?: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (videoId) {
      fetchComments(videoId);
    }
  }, [videoId]);

  const fetchComments = async (vId: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('video_id', vId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user profiles for each comment
      if (data && data.length > 0) {
        const userIds = [...new Set(data.map(c => c.user_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url')
          .in('id', userIds);

        // Merge profiles with comments
        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
        const commentsWithProfiles = data.map(comment => ({
          ...comment,
          profiles: profileMap.get(comment.user_id) || null,
        }));

        setComments(commentsWithProfiles);
      } else {
        setComments(data || []);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast.error('Erro ao carregar comentários');
    } finally {
      setLoading(false);
    }
  };

  const createComment = async (videoId: string, content: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { error } = await supabase.from('comments').insert({
        user_id: session.session.user.id,
        video_id: videoId,
        content,
      });

      if (error) throw error;

      toast.success('Comentário adicionado!');
      await fetchComments(videoId);
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao adicionar comentário');
      return { success: false, error };
    }
  };

  const deleteComment = async (commentId: string, videoId: string) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      toast.success('Comentário excluído!');
      await fetchComments(videoId);
      return { success: true };
    } catch (error: any) {
      toast.error(error.message || 'Erro ao excluir comentário');
      return { success: false, error };
    }
  };

  return {
    comments,
    loading,
    fetchComments,
    createComment,
    deleteComment,
  };
}
