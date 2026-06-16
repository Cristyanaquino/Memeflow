import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabaseClient';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { toast } from 'sonner';
import { Upload as UploadIcon } from 'lucide-react';

export default function Upload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file'); // 'file' ou 'url'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'memes',
    video_file: null as File | null,
    thumbnail_file: null as File | null,
    video_url: '', // Novo campo para URL do vídeo
  });

  const categories = ['memes', 'reactions', 'standup', 'parodies', 'satire', 'other'];

  const uploadFile = async (file: File, bucket: string) => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file);

      if (error) throw error;

      const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
      return data.publicUrl;
    } catch (error: any) {
      console.error('Upload error:', error);
      throw new Error(`Erro ao fazer upload: ${error.message}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Você precisa estar autenticado');
      return;
    }

    if (!formData.title) {
      toast.error('Preencha o título');
      return;
    }

    if (uploadMode === 'file' && !formData.video_file) {
      toast.error('Selecione um arquivo de vídeo');
      return;
    }

    if (uploadMode === 'url' && !formData.video_url) {
      toast.error('Cole a URL do vídeo');
      return;
    }

    setLoading(true);
    setUploading(true);
    try {
      let videoUrl = '';

      // Se modo for 'file', fazer upload
      if (uploadMode === 'file') {
        videoUrl = await uploadFile(formData.video_file!, 'videos');
      } else {
        // Se modo for 'url', usar a URL diretamente
        videoUrl = formData.video_url;
      }

      // Upload da thumbnail (opcional)
      let thumbnailUrl = '';
      if (formData.thumbnail_file) {
        thumbnailUrl = await uploadFile(formData.thumbnail_file, 'thumbnails');
      }

      // Salvar no banco
      const { error } = await supabase.from('videos').insert({
        user_id: user.id,
        title: formData.title,
        description: formData.description,
        category: formData.category,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        status: 'published',
      });

      if (error) throw error;

      toast.success('Vídeo enviado com sucesso! 🎉');
      navigate('/profile');
    } catch (error: any) {
      console.error('Error:', error);
      toast.error(error.message || 'Erro ao enviar vídeo');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Enviar Vídeo</h1>
        <p className="text-muted-foreground">
          Compartilhe seu melhor conteúdo com a comunidade
        </p>
      </div>

      <Card className="p-6">
        {/* Toggle entre File e URL */}
        <div className="mb-6 flex gap-2">
          <button
            type="button"
            onClick={() => setUploadMode('file')}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
              uploadMode === 'file'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
            disabled={uploading}
          >
            📁 Upload Arquivo
          </button>
          <button
            type="button"
            onClick={() => setUploadMode('url')}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
              uploadMode === 'url'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
            disabled={uploading}
          >
            🔗 Usar URL
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Título</label>
            <Input
              placeholder="Título do seu vídeo"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              disabled={uploading}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Descrição</label>
            <textarea
              placeholder="Descreva seu vídeo"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              rows={4}
              disabled={uploading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Categoria</label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="w-full px-3 py-2 border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              disabled={uploading}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat} className="capitalize">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {uploadMode === 'file' ? (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  📹 Arquivo de Vídeo (MP4, WebM, etc)
                </label>
                <Input
                  type="file"
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setFormData({ ...formData, video_file: file || null });
                  }}
                  disabled={uploading}
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  🔗 URL do Vídeo
                </label>
                <Input
                  type="url"
                  placeholder="https://exemplo.com/video.mp4"
                  value={formData.video_url}
                  onChange={(e) =>
                    setFormData({ ...formData, video_url: e.target.value })
                  }
                  disabled={uploading}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Cole a URL completa do vídeo (exemplo: https://example.com/video.mp4)
                </p>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              🖼️ Thumbnail (Opcional - JPG, PNG, etc)
            </label>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                setFormData({ ...formData, thumbnail_file: file || null });
              }}
              disabled={uploading}
            />
          </div>

          <Button
            type="submit"
            disabled={loading || uploading}
            className="w-full"
          >
            {uploading ? (
              uploadMode === 'file' ? 'Fazendo upload...' : 'Publicando...'
            ) : loading ? (
              'Processando...'
            ) : (
              <>
                <UploadIcon className="w-4 h-4 mr-2" />
                {uploadMode === 'file' ? 'Enviar Vídeo' : 'Publicar com URL'}
              </>
            )}
          </Button>
        </form>
      </Card>

      <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-900 dark:text-blue-100">
          💡 <strong>Dica:</strong> Selecione um arquivo de vídeo do seu computador. Quanto menor o arquivo, mais rápido o upload!
        </p>
      </div>
    </div>
  );
}
