# 🎬 MemeFlow - Social Network para Compartilhamento de Memes e Vídeos

Uma aplicação social network moderna para compartilhamento de vídeos de humor, memes, reações, stand-up e conteúdo cômico. Construído com **React**, **TypeScript** e **Supabase**.

## ✨ Características Principais

- **👤 Autenticação Segura**: Login, registro e recuperação de senha
- **🎥 Compartilhamento de Vídeos**: Upload de arquivos ou URL do YouTube
- **❤️ Sistema de Curtidas**: Curtir e descurtir vídeos com persistência de estado
- **💬 Comentários**: Sistema completo de comentários em tempo real
- **💌 Chat em Tempo Real**: Mensagens diretas entre usuários
- **📱 Perfis de Usuário**: Editar perfil, foto de avatar e bio
- **📺 Feed Personalizado**: Explore vídeos por categoria (memes, reações, stand-up, etc)
- **👥 Seguir Usuários**: Sistema de seguimento de criadores de conteúdo
- **📱 Interface Responsiva**: Design moderno totalmente adaptado para mobile

## 🛠️ Stack Tecnológico

### Frontend
- **React 18** com TypeScript
- **Vite** para build rápido e HMR
- **React Router** para navegação
- **Tailwind CSS** para estilização
- **Lucide React** para ícones
- **Sonner** para notificações toast

### Backend
- **Supabase** (PostgreSQL + Auth)
- **Realtime** para atualizações em tempo real
- **Storage** para uploads de vídeos e imagens
- **Row Level Security** para segurança de dados

## 📋 Pré-requisitos

- Node.js 16.x ou superior
- npm ou yarn
- Conta no Supabase

## 🚀 Instalação e Setup

### 1. Clonar o repositório

```bash
git clone https://github.com/Cristyanaquino/Memeflow.git
cd Memeflow
npm install
```

### 2. Configurar Supabase

1. Crie um novo projeto no [Supabase](https://supabase.com)
2. No SQL Editor, execute o script completo abaixo
3. Copie suas credenciais:
   - Project URL (Settings > API)
   - Anon/Public Key (Settings > API)

### 3. Configure variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

Use `.env.example` como referência - **nunca commite o `.env`**

### 4. Execute em desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5174`

## 📊 Configuração do Banco de Dados (Supabase)

Execute o SQL completo abaixo no SQL Editor do Supabase:

```sql
-- ============================================
-- TABELA DE PERFIS (vinculada ao Auth)
-- ============================================
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  humor_style TEXT CHECK (humor_style IN ('memes', 'reactions', 'standup', 'parodies', 'satire', 'other')) DEFAULT 'memes',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA PRINCIPAL DE VÍDEOS
-- ============================================
CREATE TABLE videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT CHECK (category IN ('memes', 'reactions', 'standup', 'parodies', 'satire', 'trending', 'other')) DEFAULT 'memes',
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  status TEXT CHECK (status IN ('draft', 'published', 'archived')) DEFAULT 'published',
  likes_count INT DEFAULT 0,
  comments_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA DE SEGUIDORES (FOLLOWS)
-- ============================================
CREATE TABLE follows (
  follower_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

-- ============================================
-- TABELA DE CURTIDAS
-- ============================================
CREATE TABLE likes (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, video_id)
);

-- ============================================
-- TABELA DE COMENTÁRIOS
-- ============================================
CREATE TABLE comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABELA DE CONVERSAS (CHAT)
-- ============================================
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  participant_1 UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  participant_2 UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(participant_1, participant_2),
  CHECK (participant_1 < participant_2)
);

-- ============================================
-- TABELA DE MENSAGENS
-- ============================================
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TRIGGERS PARA ATUALIZAR updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_videos_updated_at BEFORE UPDATE ON videos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- TRIGGERS PARA CONTADORES (LIKES E COMMENTS)
-- ============================================
CREATE OR REPLACE FUNCTION update_video_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE videos SET likes_count = likes_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE videos SET likes_count = likes_count - 1 WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_likes_count
AFTER INSERT OR DELETE ON likes
FOR EACH ROW EXECUTE FUNCTION update_video_likes_count();

CREATE OR REPLACE FUNCTION update_video_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE videos SET comments_count = comments_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE videos SET comments_count = comments_count - 1 WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_update_comments_count
AFTER INSERT OR DELETE ON comments
FOR EACH ROW EXECUTE FUNCTION update_video_comments_count();

-- ============================================
-- ROW LEVEL SECURITY (RLS) - PROFILES
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - VIDEOS
-- ============================================
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published videos are viewable by everyone" ON videos FOR SELECT USING (status = 'published' OR auth.uid() = user_id);
CREATE POLICY "Users can create own videos" ON videos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own videos" ON videos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own videos" ON videos FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - FOLLOWS
-- ============================================
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Follows are viewable by everyone" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can create own follows" ON follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can delete own follows" ON follows FOR DELETE USING (auth.uid() = follower_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - LIKES
-- ============================================
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Likes are viewable by everyone" ON likes FOR SELECT USING (true);
CREATE POLICY "Users can create own likes" ON likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own likes" ON likes FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - COMMENTS
-- ============================================
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments are viewable by everyone" ON comments FOR SELECT USING (true);
CREATE POLICY "Users can create own comments" ON comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON comments FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - CONVERSATIONS
-- ============================================
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations" ON conversations FOR SELECT USING (auth.uid() = participant_1 OR auth.uid() = participant_2);
CREATE POLICY "Users can create conversations" ON conversations FOR INSERT WITH CHECK (auth.uid() = participant_1 OR auth.uid() = participant_2);

-- ============================================
-- ROW LEVEL SECURITY (RLS) - MESSAGES
-- ============================================
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in own conversations" ON messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = messages.conversation_id
    AND (conversations.participant_1 = auth.uid() OR conversations.participant_2 = auth.uid())
  )
);
CREATE POLICY "Users can send messages in own conversations" ON messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id AND EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_id
    AND (conversations.participant_1 = auth.uid() OR conversations.participant_2 = auth.uid())
  )
);
CREATE POLICY "Users can update messages in own conversations" ON messages FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = messages.conversation_id
    AND (conversations.participant_1 = auth.uid() OR conversations.participant_2 = auth.uid())
  )
);

-- ============================================
-- STORAGE BUCKETS
-- ============================================
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('videos', 'videos', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('thumbnails', 'thumbnails', true);

-- Storage Policies - Avatars
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update their own avatar" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own avatar" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage Policies - Videos
CREATE POLICY "Videos are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'videos');
CREATE POLICY "Authenticated users can upload videos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'videos' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own videos" ON storage.objects FOR UPDATE USING (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own videos" ON storage.objects FOR DELETE USING (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage Policies - Thumbnails
CREATE POLICY "Thumbnails are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'thumbnails');
CREATE POLICY "Authenticated users can upload thumbnails" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'thumbnails' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own thumbnails" ON storage.objects FOR UPDATE USING (bucket_id = 'thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own thumbnails" ON storage.objects FOR DELETE USING (bucket_id = 'thumbnails' AND auth.uid()::text = (storage.foldername(name))[1]);
```

## 📁 Estrutura do Projeto

```
src/
├── components/
│   ├── layout/          # Header, Sidebar, ProtectedLayout
│   └── ui/              # Componentes reutilizáveis
├── pages/               # Páginas principais
│   ├── Feed.tsx         # Feed de vídeos
│   ├── VideoDetail.tsx  # Detalhes do vídeo
│   ├── Upload.tsx       # Upload/publicação
│   ├── Chat.tsx         # Chat em tempo real
│   ├── Profile.tsx      # Perfil do usuário
│   ├── Login.tsx        # Autenticação
│   ├── Register.tsx     # Registro
│   └── ...
├── hooks/               # Hooks customizados
│   ├── useAuth.ts       # Autenticação
│   ├── useVideos.ts     # Gerenciamento de vídeos
│   ├── useChat.ts       # Chat em tempo real
│   ├── useComments.ts   # Comentários
│   └── ...
├── lib/                 # Utilidades
│   ├── supabaseClient.ts # Configuração Supabase
│   └── validations.ts   # Validações
├── utils/               # Funções auxiliares
│   ├── cn.ts            # Class name merger
│   ├── formatDate.ts    # Formatação de datas
│   └── ...
└── main.tsx             # Entrada da aplicação
```

## ✨ Funcionalidades Implementadas

### ✅ Autenticação
- [x] Registrar novo usuário
- [x] Login com email/senha
- [x] Recuperação de senha
- [x] Logout
- [x] Proteção de rotas

### ✅ Vídeos
- [x] Upload de arquivos de vídeo
- [x] Publicar vídeos via URL (YouTube, Vimeo, etc)
- [x] Editar informações do vídeo
- [x] Deletar vídeos
- [x] Visualizar detalhes com player
- [x] Filtrar por categoria
- [x] Suporte para embed de YouTube automático

### ✅ Interações
- [x] Sistema de curtidas com persistência
- [x] Comentários em vídeos
- [x] Deletar comentários
- [x] Contador de visualizações

### ✅ Social
- [x] Chat em tempo real
- [x] Mensagens diretas
- [x] Perfil de usuário
- [x] Editar perfil
- [x] Seguir/deixar de seguir usuários

### ✅ Feed
- [x] Feed com vídeos publicados
- [x] Filtro por categoria
- [x] Explore vídeos em alta

## 🔧 Correções Recentes

- ✅ **Chat**: Corrigido erro ao enviar mensagens (problema com foreign key join)
- ✅ **Queries**: Corrigido erro `.single()` em queries que retornam zero resultados
- ✅ **Curtidas**: Sistema melhorado com persistência de estado local
- ✅ **YouTube**: Suporte completo com extração correta de ID
- ✅ **Upload**: Novo modo de publicação com URL

## 🎨 Design & Responsividade

- Design moderno e intuitivo
- Temas claro e escuro (Dark Mode)
- Totalmente responsivo:
  - Desktop (1920px+)
  - Tablet (768px - 1024px)
  - Mobile (320px - 767px)

## 🚀 Build & Deploy

### Build para produção

```bash
npm run build
```

### Deploy na Vercel (recomendado)

```bash
npm install -g vercel
vercel
```

Configure as variáveis de ambiente no Vercel Dashboard antes de fazer deploy.

## 🔐 Notas de Segurança

- ⚠️ **Nunca commite o arquivo `.env`** com credenciais
- ✅ O `.gitignore` protege arquivos sensíveis automaticamente
- ✅ Implementar CORS apropriado em produção
- ✅ Usar variáveis de ambiente para todos os dados sensíveis
- ✅ RLS (Row Level Security) habilitado no Supabase
- ✅ Autenticação via Supabase Auth (OAuth2 nativo)

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está licenciado sob a Licença MIT.

## 👨‍💻 Autor

**Cristyan Aquino**
- GitHub: [@Cristyanaquino](https://github.com/Cristyanaquino)
- Projeto: [MemeFlow](https://github.com/Cristyanaquino/Memeflow)

## 💬 Suporte & Feedback

- 🐛 Encontrou um bug? Abra uma [issue](https://github.com/Cristyanaquino/Memeflow/issues)
- 💡 Tem uma sugestão? Envie um pull request
- 📧 Dúvidas? Abra uma discussão

---

**Desenvolvido com ❤️ para a comunidade de criadores de conteúdo de humor**

*Última atualização: 2026*
