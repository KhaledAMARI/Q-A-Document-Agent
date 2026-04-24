import { Injectable } from '@nestjs/common';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable()
export class SessionStoreService {
  private sessions = new Map<string, Message[]>();

  getHistory(sessionId: string): Message[] {
    return this.sessions.get(sessionId) || [];
  }

  addMessage(sessionId: string, message: Message) {
    const history = this.getHistory(sessionId);
    history.push(message);
    
    // Limit to last 10 messages (sliding window)
    if (history.length > 10) {
      history.shift();
    }
    
    this.sessions.set(sessionId, history);
  }
}

