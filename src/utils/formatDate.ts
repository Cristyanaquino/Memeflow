import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function formatDate(dateString: string) {
  try {
    // Parse a data - se for string ISO, date-fns já interpreta como UTC
    let date = new Date(dateString);
    
    // Verifica se a data é válida
    if (isNaN(date.getTime())) {
      return 'Data inválida';
    }

    // Corrige timezone: se a data está mais de 1 hora no futuro, subtrai 3 horas (timezone do Brasil)
    const now = new Date();
    const diffInMs = date.getTime() - now.getTime();
    const diffInHours = diffInMs / (1000 * 60 * 60);
    
    if (diffInHours > 1) {
      // Subtrai 3 horas (timezone correction)
      date = new Date(date.getTime() - 3 * 60 * 60 * 1000);
    }

    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: ptBR,
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Data inválida';
  }
}

export function formatDateWithTime(dateString: string) {
  try {
    const date = new Date(dateString);
    
    if (isNaN(date.getTime())) {
      return 'Data inválida';
    }

    return date.toLocaleString('pt-BR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Data inválida';
  }
}
