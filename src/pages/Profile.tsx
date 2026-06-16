import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import { useVideos } from '../hooks/useVideos';
import { useChat } from '../hooks/useChat';
import { Button } from '../components/ui/button';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Card } from '../components/ui/card';
import { supabase } from '../lib/supabaseClient';
import { Heart, MessageCircle, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [userId, setUserId] = useState<string | undefined>();
  const [isFollowing, setIsFollowing] = useState(false);
  const [showFollowConfirm, setShowFollowConfirm] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [messagingLoading, setMessagingLoading] = useState(false);

  useEffect(() => {
    const fetchUserId = async () => {
      if (username) {
        const { data } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', username)
          .single();
        
        if (data) {
          setUserId(data.id);
          if (user?.id) {
            const { data: followData } = await supabase
              .from('follows')
              .select('*')
              .eq('follower_id', user.id)
              .eq('following_id', data.id)
              .maybeSingle();
            setIsFollowing(!!followData);
          }
        }
      } else if (!authLoading && user) {
        setUserId(user.id);
      }
    };

    fetchUserId();
  }, [username, user, authLoading]);

  const { profile, loading } = useProfile(userId);
  const { videos } = useVideos(userId ? { userId } : undefined);
  const { getOrCreateConversation } = useChat();

  const handleFollow = async () => {
    if (!user || !userId) return;

    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', userId);
      } else {
        await supabase
          .from('follows')
          .insert({ follower_id: user.id, following_id: userId });
      }
      setIsFollowing(!isFollowing);
      setShowFollowConfirm(false);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleMessageClick = async () => {
    if (!user || !userId) return;

    setMessagingLoading(true);
    try {
      const result = await getOrCreateConversation(userId);
      if (result.success) {
        navigate('/chat');
      }
    } finally {
      setMessagingLoading(false);
    }
  };

  if (loading || authLoading) {
    return <div className="py-12 text-center">Carregando...</div>;
  }

  if (!profile) {
    return <div className="py-12 text-center">Perfil não encontrado</div>;
  }

  const isOwnProfile = user?.id === userId;

  return (
    <div className="space-y-6">
      {/* Header do Perfil */}
      <Card className="p-6 bg-gradient-to-r from-primary/10 to-secondary/10">
        <div className="flex gap-6">
          <Avatar className="w-20 h-20">
            <AvatarImage src={profile.avatar_url || undefined} />
            <AvatarFallback className="text-2xl">
              {profile.full_name?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <h1 className="text-3xl font-bold">{profile.full_name}</h1>
            <p className="text-muted-foreground">@{profile.username}</p>
            {profile.bio && <p className="mt-2">{profile.bio}</p>}

            <div className="flex gap-6 mt-4 text-sm">
              <div>
                <span className="font-bold">{profile.videos_count || 0}</span>
                <p className="text-muted-foreground">Vídeos</p>
              </div>
              <div>
                <span className="font-bold">{profile.followers_count || 0}</span>
                <p className="text-muted-foreground">Seguidores</p>
              </div>
              <div>
                <span className="font-bold">{profile.following_count || 0}</span>
                <p className="text-muted-foreground">Seguindo</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {isOwnProfile ? (
              <>
                <Button onClick={() => navigate('/upload')}>Enviar Vídeo</Button>
                <Button variant="outline" onClick={() => navigate('/edit-profile')}>
                  Editar Perfil
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant={isFollowing ? 'outline' : 'default'}
                  onClick={() => setShowFollowConfirm(true)}
                  disabled={followLoading}
                >
                  {isFollowing ? 'Seguindo' : 'Seguir'}
                </Button>
                <Button 
                  variant="outline"
                  onClick={handleMessageClick}
                  disabled={messagingLoading}
                >
                  Mensagem
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Vídeos */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Vídeos</h2>
        {videos.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            Nenhum vídeo publicado ainda
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {videos.map((video) => (
              <Card key={video.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <Link to={`/video/${video.id}`}>
                  <div className="aspect-video relative bg-muted group">
                    {video.thumbnail_url ? (
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play className="w-16 h-16 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                </Link>
                <div className="p-3">
                  <h3 className="font-semibold line-clamp-2">{video.title}</h3>
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      {video.likes_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      {video.comments_count}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Follow Dialog */}
      <ConfirmDialog
        isOpen={showFollowConfirm}
        title={isFollowing ? 'Deixar de Seguir' : 'Seguir Usuário'}
        message={
          isFollowing
            ? `Tem certeza que deseja parar de seguir ${profile?.full_name}?`
            : `Tem certeza que deseja seguir ${profile?.full_name}?`
        }
        confirmText={isFollowing ? 'Deixar de Seguir' : 'Seguir'}
        cancelText="Cancelar"
        isDangerous={isFollowing}
        isLoading={followLoading}
        onConfirm={handleFollow}
        onCancel={() => setShowFollowConfirm(false)}
      />
    </div>
  );
}
