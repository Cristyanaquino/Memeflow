import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { toast } from 'sonner';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read: boolean;
  created_at: string;
  sender?: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
}

export interface Conversation {
  id: string;
  participant_1: string;
  participant_2: string;
  created_at: string;
  other_user?: {
    id: string;
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
  last_message?: Message;
  unread_count?: number;
}

export function useChat(conversationId?: string) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  useEffect(() => {
    fetchConversations();

    // Cleanup
    return () => {
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    if (conversationId) {
      fetchMessages(conversationId);
      subscribeToMessages(conversationId);
    }

    return () => {
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, [conversationId]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) return;

      const userId = session.session.user.id;

      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant_1.eq.${userId},participant_2.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch other user info and last message for each conversation
      const conversationsWithDetails = await Promise.all(
        (data || []).map(async (conv) => {
          const otherUserId = conv.participant_1 === userId ? conv.participant_2 : conv.participant_1;

          // Get other user profile
          let profile = null;
          try {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('id, username, full_name, avatar_url')
              .eq('id', otherUserId)
              .maybeSingle();
            profile = profileData;
          } catch (err) {
            console.error('Error fetching profile for conversation:', err);
          }

          // Get last message
          let lastMessage = null;
          try {
            const { data: messageData } = await supabase
              .from('messages')
              .select('*')
              .eq('conversation_id', conv.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            lastMessage = messageData;
          } catch (err) {
            console.error('Error fetching last message for conversation:', err);
          }

          // Count unread messages
          let unreadCount = 0;
          try {
            const { count } = await supabase
              .from('messages')
              .select('*', { count: 'exact', head: true })
              .eq('conversation_id', conv.id)
              .eq('read', false)
              .neq('sender_id', userId);
            unreadCount = count || 0;
          } catch (err) {
            console.error('Error counting unread messages:', err);
          }

          return {
            ...conv,
            other_user: profile,
            last_message: lastMessage,
            unread_count: unreadCount,
          };
        })
      );

      setConversations(conversationsWithDetails);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Erro ao carregar conversas');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Fetch sender info for each message
      const messagesWithSenders = await Promise.all(
        (data || []).map(async (message) => {
          try {
            const { data: sender } = await supabase
              .from('profiles')
              .select('username, full_name, avatar_url')
              .eq('id', message.sender_id)
              .maybeSingle();
            return { ...message, sender: sender || undefined };
          } catch (err) {
            console.error('Error fetching sender profile:', err);
            return { ...message, sender: undefined };
          }
        })
      );

      setMessages(messagesWithSenders);

      // Mark messages as read
      const { data: session } = await supabase.auth.getSession();
      if (session.session?.user) {
        try {
          await supabase
            .from('messages')
            .update({ read: true })
            .eq('conversation_id', convId)
            .neq('sender_id', session.session.user.id);
        } catch (err) {
          console.error('Error marking messages as read:', err);
        }
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Erro ao carregar mensagens');
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = (convId: string) => {
    if (channel) {
      channel.unsubscribe();
    }

    const newChannel = supabase
      .channel(`messages:${convId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${convId}`,
        },
        async (payload) => {
          // Fetch sender info
          const { data: sender } = await supabase
            .from('profiles')
            .select('username, full_name, avatar_url')
            .eq('id', (payload.new as Message).sender_id)
            .single();

          setMessages((prev) => [...prev, { ...payload.new as Message, sender }]);
        }
      )
      .subscribe();

    setChannel(newChannel);
  };

  const getOrCreateConversation = async (otherUserId: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const userId = session.session.user.id;
      const [p1, p2] = [userId, otherUserId].sort();

      // Check if conversation exists
      const { data: existing } = await supabase
        .from('conversations')
        .select('*')
        .eq('participant_1', p1)
        .eq('participant_2', p2)
        .maybeSingle();

      if (existing) {
        return { success: true, conversation: existing };
      }

      // Create new conversation
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          participant_1: p1,
          participant_2: p2,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchConversations();
      return { success: true, conversation: data };
    } catch (error: any) {
      console.error('Error in getOrCreateConversation:', error);
      toast.error(error.message || 'Erro ao criar conversa');
      return { success: false, error };
    }
  };

  const sendMessage = async (convId: string, content: string) => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.from('messages').insert({
        conversation_id: convId,
        sender_id: session.session.user.id,
        content,
      }).select().single();

      if (error) throw error;

      return { success: true, message: data };
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(error.message || 'Erro ao enviar mensagem');
      return { success: false, error };
    }
  };

  return {
    conversations,
    messages,
    loading,
    fetchConversations,
    fetchMessages,
    getOrCreateConversation,
    sendMessage,
  };
}
