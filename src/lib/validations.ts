import { z } from 'zod';

// Auth Schemas
export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});

export const registerSchema = z.object({
  fullName: z.string().min(3, 'Nome completo deve ter no mínimo 3 caracteres'),
  username: z.string()
    .min(3, 'Username deve ter no mínimo 3 caracteres')
    .max(20, 'Username deve ter no máximo 20 caracteres')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username deve conter apenas letras, números e underline'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Email inválido'),
});

// Profile Schemas
export const profileSchema = z.object({
  fullName: z.string().min(3, 'Nome completo deve ter no mínimo 3 caracteres'),
  username: z.string()
    .min(3, 'Username deve ter no mínimo 3 caracteres')
    .max(20, 'Username deve ter no máximo 20 caracteres')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username deve conter apenas letras, números e underline'),
  bio: z.string().max(300, 'Bio deve ter no máximo 300 caracteres').optional(),
  humorStyle: z.enum(['memes', 'reactions', 'standup', 'parodies', 'satire', 'other']),
  avatarUrl: z.string().url('URL inválida').optional().or(z.literal('')),
});

// Video Schemas
export const videoSchema = z.object({
  title: z.string().min(3, 'Título deve ter no mínimo 3 caracteres').max(100, 'Título deve ter no máximo 100 caracteres'),
  description: z.string().max(500, 'Descrição deve ter no máximo 500 caracteres').optional(),
  category: z.enum(['memes', 'reactions', 'standup', 'parodies', 'satire', 'trending', 'other']),
  videoUrl: z.string().min(1, 'URL do vídeo é obrigatória'),
  thumbnailUrl: z.string().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
});

// Comment Schema
export const commentSchema = z.object({
  content: z.string().min(1, 'Comentário não pode estar vazio').max(500, 'Comentário deve ter no máximo 500 caracteres'),
});

// Message Schema
export const messageSchema = z.object({
  content: z.string().min(1, 'Mensagem não pode estar vazia').max(1000, 'Mensagem deve ter no máximo 1000 caracteres'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type VideoInput = z.infer<typeof videoSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
export type MessageInput = z.infer<typeof messageSchema>;
