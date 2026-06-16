import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Play } from 'lucide-react';
import { useVideos } from '../hooks/useVideos';
import { formatDate } from '../utils/formatDate';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';

export default function Feed() {
  const [category, setCategory] = useState<string>('all');
  const { videos, loading, likeVideo, unlikeVideo } = useVideos({ category: category === 'all' ? undefined : category });

  const categories = [
    { value: 'all', label: 'Todos' },
    { value: 'memes', label: 'Memes' },
    { value: 'reactions', label: 'Reações' },
    { value: 'standup', label: 'Stand-up' },
    { value: 'parodies', label: 'Paródias' },
    { value: 'satire', label: 'Sátira' },
    { value: 'trending', label: 'Em Alta 🔥' },
  ];

  const handleLike = async (videoId: string, isLiked: boolean) => {
    if (isLiked) {
      await unlikeVideo(videoId);
    } else {
      await likeVideo(videoId);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Feed</h1>
        <p className="text-muted-foreground">
          Os melhores memes e vídeos de humor
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <Button
            key={cat.value}
            variant={category === cat.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategory(cat.value)}
            className="whitespace-nowrap"
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="h-96 animate-pulse bg-muted" />
          ))}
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
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </Link>

              <div className="p-4 space-y-3">
                <Link to={`/video/${video.id}`}>
                  <h3 className="font-semibold line-clamp-2 hover:text-primary transition-colors">
                    {video.title}
                  </h3>
                </Link>

                <Link
                  to={`/profile/${video.profiles?.username}`}
                  className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={video.profiles?.avatar_url || undefined} />
                    <AvatarFallback>
                      {video.profiles?.full_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {video.profiles?.full_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      @{video.profiles?.username}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <button
                    onClick={() => handleLike(video.id, video.is_liked || false)}
                    className="flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <Heart
                      className={`w-4 h-4 ${video.is_liked ? 'fill-primary text-primary' : ''}`}
                    />
                    {video.likes_count}
                  </button>

                  <Link
                    to={`/video/${video.id}#comments`}
                    className="flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {video.comments_count}
                  </Link>

                  <span className="ml-auto text-xs">
                    {formatDate(video.created_at)}
                  </span>
                </div>

                <div>
                  <span className="inline-block px-2 py-1 text-xs rounded-full bg-primary/10 text-primary">
                    {video.category}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && videos.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            Nenhum vídeo encontrado nesta categoria.
          </p>
        </div>
      )}
    </div>
  );
}
