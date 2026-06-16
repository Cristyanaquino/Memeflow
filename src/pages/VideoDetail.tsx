import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useVideos } from '../hooks/useVideos';
import { useComments } from '../hooks/useComments';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabaseClient';
import { formatDate } from '../utils/formatDate';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Heart, MessageCircle, Share2, Trash2, Edit2 } from 'lucide-react';
import { toast } from 'sonner';

export default function VideoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { deleteVideo } = useVideos();
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [showDeleteCommentConfirm, setShowDeleteCommentConfirm] = useState(false);
  const { comments, createComment, deleteComment, fetchComments } = useComments(id);
  const [commentContent, setCommentContent] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    fetchVideo();
  }, [id]);

  const fetchVideo = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('videos')
        .select(
          `
          *,
          profiles(username, full_name, avatar_url)
        `
        )
        .eq('id', id)
        .single();

      if (error) throw error;
      setVideo(data);

      if (user) {
        const { data: likeData } = await supabase
          .from('likes')
          .select('*')
          .eq('user_id', user.id)
          .eq('video_id', id)
          .maybeSingle();
        setIsLiked(!!likeData);
      }
    } catch (error) {
      console.error('Error fetching video:', error);
      toast.error('Erro ao carregar vídeo');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Você precisa estar autenticado');
      return;
    }

    try {
      if (isLiked) {
        await supabase.from('likes').delete().eq('video_id', id).eq('user_id', user.id);
        setIsLiked(false);
        setVideo({ ...video, likes_count: video.likes_count - 1 });
      } else {
        await supabase.from('likes').insert({ video_id: id, user_id: user.id });
        setIsLiked(true);
        setVideo({ ...video, likes_count: video.likes_count + 1 });
      }
    } catch (error) {
      console.error('Error liking video:', error);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim()) return;

    setSubmittingComment(true);
    try {
      await createComment(id!, commentContent);
      setCommentContent('');
      fetchComments(id!);
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteVideo = async () => {
    setDeleting(true);
    try {
      const result = await deleteVideo(id!);
      if (result.success) {
        toast.success('Vídeo deletado com sucesso!');
        navigate('/profile');
      }
    } catch (error: any) {
      console.error('Error:', error);
      toast.error(error.message || 'Erro ao deletar vídeo');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!deletingCommentId) return;

    try {
      await deleteComment(deletingCommentId, id!);
      setShowDeleteCommentConfirm(false);
      setDeletingCommentId(null);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  if (loading) {
    return <div className="py-12 text-center">Carregando...</div>;
  }

  const getYoutubeEmbedUrl = (url: string) => {
    let videoId = '';
    
    // Extrair ID de diferentes formatos de URL do YouTube
    if (url.includes('youtube.com/watch')) {
      const match = url.match(/v=([a-zA-Z0-9_-]{11})/);
      videoId = match ? match[1] : '';
    } else if (url.includes('youtu.be/')) {
      const match = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
      videoId = match ? match[1] : '';
    } else if (url.includes('youtube.com/embed')) {
      const match = url.match(/embed\/([a-zA-Z0-9_-]{11})/);
      videoId = match ? match[1] : '';
    }
    
    return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
  };

  if (!video) {
    return <div className="py-12 text-center">Vídeo não encontrado</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vídeo */}
        <div className="lg:col-span-2">
          <Card className="p-0 overflow-hidden">
            {video.video_url.includes('youtube') || video.video_url.includes('youtu.be') ? (
              <iframe
                src={getYoutubeEmbedUrl(video.video_url)}
                className="w-full aspect-video"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            ) : (
              <video
                src={video.video_url}
                controls
                className="w-full aspect-video bg-black"
              />
            )}
          </Card>

          <Card className="p-6 mt-4">
            <h1 className="text-3xl font-bold mb-4">{video.title}</h1>

            <div className="flex items-center justify-between mb-6">
              <Link
                to={`/profile/${video.profiles?.username}`}
                className="flex items-center gap-3 hover:opacity-80 transition-opacity"
              >
                <Avatar className="w-12 h-12">
                  <AvatarImage src={video.profiles?.avatar_url || undefined} />
                  <AvatarFallback>
                    {video.profiles?.full_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{video.profiles?.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    @{video.profiles?.username}
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-2">
                <div className="text-sm text-muted-foreground">
                  {formatDate(video.created_at)}
                </div>
                
                {user?.id === video.user_id && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/video/${id}/edit`)}
                      className="flex items-center gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Editar
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleting}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Deletar
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-4 mb-6">
              <Button
                variant={isLiked ? 'default' : 'outline'}
                onClick={handleLike}
                className="flex items-center gap-2"
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                {video.likes_count}
              </Button>

              <Button variant="outline" className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                {video.comments_count}
              </Button>

              <Button variant="outline" className="flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                Compartilhar
              </Button>
            </div>

            {video.description && (
              <div className="prose dark:prose-invert max-w-none">
                <p>{video.description}</p>
              </div>
            )}

            <div className="mt-4">
              <span className="inline-block px-3 py-1 text-sm rounded-full bg-primary/10 text-primary capitalize">
                {video.category}
              </span>
            </div>
          </Card>

          {/* Comentários */}
          <Card className="p-6 mt-4">
            <h2 className="text-2xl font-bold mb-6">Comentários</h2>

            {user ? (
              <form onSubmit={handleAddComment} className="mb-6 space-y-4">
                <textarea
                  placeholder="Deixe seu comentário..."
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  rows={3}
                />
                <Button type="submit" disabled={submittingComment}>
                  {submittingComment ? 'Enviando...' : 'Comentar'}
                </Button>
              </form>
            ) : (
              <Card className="p-4 mb-6 bg-muted">
                <p className="text-center text-muted-foreground">
                  <Link to="/login" className="text-primary hover:underline">
                    Faça login
                  </Link>
                  {' '}para comentar
                </p>
              </Card>
            )}

            <div className="space-y-4">
              {comments.map((comment) => (
                <Card key={comment.id} className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <Link
                      to={`/profile/${comment.profiles?.username}`}
                      className="flex items-center gap-2 hover:opacity-80"
                    >
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={comment.profiles?.avatar_url || undefined} />
                        <AvatarFallback>
                          {comment.profiles?.full_name?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-sm">
                          {comment.profiles?.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(comment.created_at)}
                        </p>
                      </div>
                    </Link>

                    {user?.id === comment.user_id && (
                      <button
                        onClick={() => {
                          setDeletingCommentId(comment.id);
                          setShowDeleteCommentConfirm(true);
                        }}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p>{comment.content}</p>
                </Card>
              ))}
            </div>

            {comments.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum comentário ainda. Seja o primeiro!
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar - Recomendações */}
        <div className="lg:col-span-1">
          <h3 className="text-xl font-bold mb-4">Mais Vídeos</h3>
          <p className="text-muted-foreground text-sm">
            Vídeos recomendados em breve
          </p>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Deletar Vídeo"
        message="Tem certeza que deseja deletar este vídeo? Esta ação não pode ser desfeita e todos os comentários e curtidas serão removidos."
        confirmText="Deletar"
        cancelText="Cancelar"
        isDangerous={true}
        isLoading={deleting}
        onConfirm={handleDeleteVideo}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {/* Confirm Delete Comment Dialog */}
      <ConfirmDialog
        isOpen={showDeleteCommentConfirm}
        title="Deletar Comentário"
        message="Tem certeza que deseja deletar este comentário? Esta ação não pode ser desfeita."
        confirmText="Deletar"
        cancelText="Cancelar"
        isDangerous={true}
        isLoading={false}
        onConfirm={handleDeleteComment}
        onCancel={() => {
          setShowDeleteCommentConfirm(false);
          setDeletingCommentId(null);
        }}
      />
    </div>
  );
}
