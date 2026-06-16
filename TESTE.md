# 🧪 Guia de Testes - MemeFlow

## 🚀 Preparação do Ambiente

### 1. Configurar Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta
2. Crie um novo projeto
3. Aguarde a criação do projeto (pode levar alguns minutos)
4. Vá em **SQL Editor** e execute todo o conteúdo do README.md (seção de SQL)
5. Vá em **Settings** > **API** e copie:
   - Project URL
   - Anon/Public Key

### 2. Configurar Variáveis de Ambiente

Crie o arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://xyzabc123.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Instalar e Executar

```bash
npm install
npm run dev
```

## 📱 Fluxo de Teste Completo

### Teste 1: Autenticação

1. **Acesse** `http://localhost:5173`
   - Deve redirecionar para `/login`

2. **Clique em "Cadastre-se"**
   - Preencha o formulário de registro:
     - Nome Completo: "João Silva"
     - Username: "joaosilva"
     - Email: "joao@example.com"
     - Senha: "123456"
     - Confirmar Senha: "123456"
   - Clique em "Criar conta"
   - Deve mostrar toast de sucesso
   - Deve redirecionar para `/login`

3. **Faça Login**
   - Email: "joao@example.com"
   - Senha: "123456"
   - Clique em "Entrar"
   - Deve redirecionar para `/` (Feed)

### Teste 2: Interface

1. **Header**
   - ✅ Logo "MemeFlow" à esquerda
   - ✅ Barra de busca no centro (desktop)
   - ✅ Botão de Upload
   - ✅ Botão de tema (sol/lua)
   - ✅ Ícone de notificações
   - ✅ Avatar do usuário
   - ✅ Botão de logout

2. **Sidebar (Desktop) / Bottom Nav (Mobile)**
   - ✅ Feed (ativo por padrão)
   - ✅ Explorar
   - ✅ Upload
   - ✅ Chat
   - ✅ Perfil

3. **Tema Claro/Escuro**
   - Clique no botão de tema
   - Deve alternar entre claro e escuro
   - Deve persistir após refresh

### Teste 3: Feed de Vídeos

1. **Criar Vídeo de Teste via SQL**

Como ainda não temos a página de upload completa, vamos criar vídeos direitamente no Supabase:

```sql
-- No SQL Editor do Supabase

-- 1. Pegar seu user_id
SELECT id, email FROM auth.users LIMIT 1;

-- 2. Inserir vídeo de teste (substitua USER_ID_AQUI pelo ID do passo 1)
INSERT INTO videos (user_id, title, description, category, video_url, thumbnail_url, status)
VALUES 
  ('USER_ID_AQUI', 'Meme do Gato Engraçado', 'Um gato fazendo coisas engraçadas', 'memes', 
   'https://example.com/video1.mp4', 
   'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400', 
   'published'),
   
  ('USER_ID_AQUI', 'Reação Épica', 'Reação hilária a algo inesperado', 'reactions',
   'https://example.com/video2.mp4',
   'https://images.unsplash.com/photo-1573865526739-10c1d3abf59e?w=400',
   'published'),
   
  ('USER_ID_AQUI', 'Stand-up Incrível', 'Piada de stand-up muito boa', 'standup',
   'https://example.com/video3.mp4',
   'https://images.unsplash.com/photo-1527224538127-2104bb29aedb?w=400',
   'published');
```

2. **Visualizar Feed**
   - Volte para o navegador e atualize a página
   - Deve mostrar os 3 vídeos criados
   - Cada card deve ter:
     - Thumbnail
     - Título
     - Avatar e nome do usuário
     - Contador de likes e comentários
     - Tag de categoria
     - Data relativa

3. **Testar Filtros**
   - Clique em "Memes" - deve mostrar apenas memes
   - Clique em "Reações" - deve mostrar apenas reações
   - Clique em "Todos" - deve mostrar todos os vídeos

4. **Testar Curtidas**
   - Clique no ícone de coração em um vídeo
   - Deve ficar preenchido e vermelho
   - O contador deve aumentar em 1
   - Clique novamente para descurtir
   - Deve voltar ao normal e contador diminuir

### Teste 4: Logout

1. Clique no botão de logout
2. Deve redirecionar para `/login`
3. Tente acessar `/` diretamente
4. Deve redirecionar para `/login` (rota protegida)

## 🎨 Verificação Visual

### Cores e Design

1. **Modo Claro**
   - Fundo branco
   - Texto escuro
   - Roxo primário: #7c3aed
   - Rosa secundário: #ec4899
   - Amarelo accent: #facc15

2. **Modo Escuro**
   - Fundo preto/escuro
   - Texto claro
   - Mesmas cores de destaque

3. **Gradientes**
   - Logo "MemeFlow" tem gradiente roxo→rosa
   - Botões primários podem usar gradientes

### Responsividade

1. **Desktop (>1024px)**
   - Sidebar visível à esquerda
   - Grid de vídeos em 3 colunas
   - Barra de busca visível

2. **Tablet (768px-1024px)**
   - Grid de vídeos em 2 colunas
   - Bottom navigation ao invés de sidebar

3. **Mobile (<768px)**
   - Grid de vídeos em 1 coluna
   - Bottom navigation
   - Barra de busca oculta

## 🐛 Problemas Comuns

### Erro: "Invalid Supabase credentials"
- Verifique se o arquivo `.env` existe
- Verifique se as variáveis estão corretas
- Reinicie o servidor de desenvolvimento

### Erro: "RLS policy violation"
- Execute todo o SQL do README.md
- Verifique se as políticas RLS foram criadas
- Teste com um usuário autenticado

### Vídeos não aparecem
- Verifique se o SQL de inserção foi executado
- Verifique se o status é 'published'
- Verifique se o user_id está correto
- Verifique no console do navegador por erros

### Curtidas não funcionam
- Verifique se está autenticado
- Verifique as políticas RLS da tabela 'likes'
- Verifique os triggers no banco de dados

## 📊 Dados de Teste Adicionais

### Criar múltiplos usuários (SQL)

```sql
-- Crie mais usuários via interface de registro
-- Ou insira direto no banco (não recomendado para produção)
```

### Popular com mais vídeos

```sql
-- Inserir 10 vídeos variados
INSERT INTO videos (user_id, title, description, category, video_url, thumbnail_url, status)
SELECT 
  (SELECT id FROM auth.users LIMIT 1),
  'Vídeo Teste ' || generate_series,
  'Descrição do vídeo teste ' || generate_series,
  (ARRAY['memes', 'reactions', 'standup', 'parodies', 'satire'])[1 + MOD(generate_series, 5)],
  'https://example.com/video' || generate_series || '.mp4',
  'https://images.unsplash.com/photo-' || (1500000000 + generate_series) || '?w=400',
  'published'
FROM generate_series(1, 10);
```

## ✅ Checklist de Testes

- [ ] Registro de usuário funciona
- [ ] Login funciona
- [ ] Logout funciona
- [ ] Redirecionamento de rotas protegidas funciona
- [ ] Feed carrega vídeos
- [ ] Filtros de categoria funcionam
- [ ] Sistema de curtidas funciona
- [ ] Tema claro/escuro alterna
- [ ] Layout é responsivo
- [ ] Sidebar/Bottom nav funciona
- [ ] Toast notifications aparecem
- [ ] Avatar do usuário aparece no header
- [ ] Loading states aparecem (skeletons)

## 🎯 Próximos Testes (Após Implementação)

### Upload de Vídeo
- [ ] Formulário de upload funciona
- [ ] Preview de vídeo funciona
- [ ] Upload para Supabase Storage funciona
- [ ] Progress bar aparece

### Detalhes do Vídeo
- [ ] Player de vídeo funciona
- [ ] Comentários carregam
- [ ] Adicionar comentário funciona
- [ ] Informações do autor aparecem

### Perfil
- [ ] Página de perfil carrega
- [ ] Grid de vídeos do usuário aparece
- [ ] Botão de seguir funciona
- [ ] Estatísticas aparecem corretamente

### Chat
- [ ] Lista de conversas carrega
- [ ] Mensagens aparecem em tempo real
- [ ] Enviar mensagem funciona
- [ ] Indicador de não lidas funciona
