import { useState, useEffect } from 'react';
import { useChat } from '../hooks/useChat';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '../components/ui/avatar';
import { Send } from 'lucide-react';
import { toast } from 'sonner';

export default function Chat() {
  const { user } = useAuth();
  const { conversations, messages, fetchMessages, sendMessage } = useChat();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConversation || !messageContent.trim()) return;

    setLoading(true);
    try {
      const result = await sendMessage(selectedConversation, messageContent);
      if (!result.success) throw result.error;

      setMessageContent('');
      await fetchMessages(selectedConversation);
      toast.success('Mensagem enviada!');
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error('Erro ao enviar mensagem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Chat</h1>
        <p className="text-muted-foreground">Converse com outros criadores</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Lista de Conversas */}
        <Card className="md:col-span-1">
          <div className="p-4 space-y-2">
            {conversations.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Nenhuma conversa iniciada
              </p>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => {
                    setSelectedConversation(conversation.id);
                    fetchMessages(conversation.id);
                  }}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedConversation === conversation.id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={conversation.other_user?.avatar_url || undefined} />
                      <AvatarFallback>
                        {conversation.other_user?.full_name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate text-sm">
                        {conversation.other_user?.full_name}
                      </p>
                      <p className="text-xs opacity-75 truncate">
                        {conversation.last_message?.content}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Área de Mensagens */}
        {selectedConversation ? (
          <Card className="md:col-span-3 flex flex-col">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.sender_id === user?.id ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-xs px-4 py-2 rounded-lg ${
                      message.sender_id === user?.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className="text-xs opacity-75 mt-1">
                      {new Date(message.created_at).toLocaleTimeString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="p-4 border-t flex gap-2">
              <Input
                placeholder="Digite sua mensagem..."
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                disabled={loading}
              />
              <Button type="submit" disabled={loading} size="icon">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </Card>
        ) : (
          <Card className="md:col-span-3 flex items-center justify-center p-12">
            <p className="text-muted-foreground text-center">
              Selecione uma conversa para começar
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
