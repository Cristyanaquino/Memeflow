import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Play } from 'lucide-react';
import { useVideos } from '../hooks/useVideos';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';

export default function Explore() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { videos, loading, likeVideo, unlikeVideo } = useVideos({
    category: selectedCategory === 'all' ? undefined : selectedCategory,
  });

  const categories = [
    'memes',
    'reactions',
    'standup',
    'parodies',
    'satire',
    'trending',
  ];

  const filteredVideos = videos.filter((video) =>
    video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    video.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLike = (videoId: string, isLiked: boolean) => {
    if (isLiked) {
      unlikeVideo(videoId);
    } else {
      likeVideo(videoId);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Explorar</h1>
        <p className="text-muted-foreground">
          Descubra novos criadores e conteúdo incrível
        </p>
      </div>

      <div className="space-y-4">
        <Input
          placeholder="Buscar vídeos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full"
        />

        <div className="flex gap-2 overflow-x-auto pb-2">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory('all')}
            className="whitespace-nowrap"
          >
            Todos
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="whitespace-nowrap capitalize"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="h-96 animate-pulse bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVideos.map((video) => (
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
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredVideos.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {searchTerm
              ? 'Nenhum vídeo encontrado com esse termo'
              : 'Nenhum vídeo disponível nesta categoria'}
          </p>
        </div>
      )}
    </div>
  );
}
