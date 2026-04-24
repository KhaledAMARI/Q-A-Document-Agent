import { Injectable, Logger } from '@nestjs/common';
import { google } from '@ai-sdk/google';
import { streamText, generateObject, generateText } from 'ai';
import { z } from 'zod';
import { ConfigService } from '@nestjs/config';
import { EmbeddingService } from '../ai/embedding/embedding.service';
import { VectorService } from '../ai/vector/vector.service';
import { SessionStoreService } from './session-store/session-store.service';
import { SYSTEM_PROMPT } from '../prompts/system-prompt';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private configService: ConfigService,
    private embeddingService: EmbeddingService,
    private vectorService: VectorService,
    private sessionStore: SessionStoreService,
  ) {}

  private async withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      if ((error.message?.includes('429') || error.status === 429) && retries > 0) {
        this.logger.warn(`⚠️ Quota exceeded. Retrying in ${delay}ms... (${retries} retries left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  async chat(message: string, sessionId: string): Promise<any> {
    const history = this.sessionStore.getHistory(sessionId);
    const googleModel = google('gemini-flash-latest');

    // 1. Query Rewriting (Contextualize the user query)
    let searchContext = message;
    if (history.length > 0) {
      this.logger.log('🔄 Rewriting query...');
      const { text: rewrittenQuery } = await this.withRetry(() => generateText({
        model: googleModel,
        prompt: `Given the following conversation history and a follow-up question, rewrite the question to be a standalone search query.
        
        History:
        ${history.map(m => `${m.role}: ${m.content}`).join('\n')}
        
        Follow-up: ${message}
        
        Standalone query:`,
      }));
      searchContext = rewrittenQuery;
      this.logger.log(`✅ Rewritten: ${searchContext}`);
    }

    // 2. Generate embedding for the (possibly rewritten) query
    this.logger.log('🧠 Generating embedding...');
    const queryEmbedding = await this.embeddingService.embedText(searchContext);

    // 3. Retrieve relevant chunks
    this.logger.log('🔍 Querying Vector Database...');
    const matches = await this.vectorService.query(queryEmbedding, 5);
    this.logger.log(`✅ Found ${matches.length} matches`);

    
    // 4. Construct context string
    const context = matches
      .map((match: any, i: number) => `[${i + 1}] Title: ${match.metadata.sourceTitle}. Text: ${match.metadata.text}`)
      .join('\n\n');

    // 5. Save user message to history
    this.sessionStore.addMessage(sessionId, { role: 'user', content: message });

    // 6. Stream the response
    return this.withRetry(async () => streamText({
      model: googleModel,
      system: `${SYSTEM_PROMPT}\n\nContext:\n${context}`,
      prompt: message,
      onFinish: (result) => {
        // Save assistant response to history
        this.sessionStore.addMessage(sessionId, { role: 'assistant', content: result.text });
      },
    }));
  }


  async getCitations(message: string, assistantResponse: string) {
    const googleModel = google('gemini-flash-latest');
    
    return this.withRetry(() => generateObject({
      model: googleModel,
      schema: z.object({
        citations: z.array(z.object({
          id: z.number(),
          sourceTitle: z.string(),
          excerpt: z.string(),
        })),
      }),
      prompt: `Based on the assistant's response and the provided context, extract the citations.
      
      Assistant Response: ${assistantResponse}
      `,
    }));
  }
}

