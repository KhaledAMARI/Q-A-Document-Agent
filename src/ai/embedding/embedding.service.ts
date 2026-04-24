import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class EmbeddingService implements OnModuleInit {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const apiKey = this.configService.get<string>('GOOGLE_AI_API_KEY') || process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('GOOGLE_AI_API_KEY is not defined');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    // Use gemini-embedding-001 as it is confirmed to be available
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-embedding-001' });
  }

  private async withRetry<T>(fn: () => Promise<T>, retries = 5, delay = 5000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      const isRateLimit = error.message?.includes('429') || error.status === 429;
      if (isRateLimit && retries > 0) {
        console.warn(`⚠️ Quota exceeded (429). Retrying in ${delay}ms... (${retries} retries left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  async embedText(text: string): Promise<number[]> {
    return this.withRetry(async () => {
      const result = await this.model.embedContent(text);
      return result.embedding.values.slice(0, 768);
    });
  }

  async embedMany(texts: string[]): Promise<number[][]> {
    const batchSize = 20; // Smaller batches to avoid hitting TPM/RPM limits
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      console.log(`📡 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(texts.length / batchSize)} (${batch.length} chunks)...`);

      const batchResult = await this.withRetry(async () => {
        const result = await this.model.batchEmbedContents({
          requests: batch.map((text: string) => ({ content: { role: 'user', parts: [{ text }] } })),
        });
        return result.embeddings.map((e: any) => e.values.slice(0, 768));
      });

      allEmbeddings.push(...batchResult);

      // Add a delay between batches to stay under the 15 RPM limit
      if (i + batchSize < texts.length) {
        const pacingDelay = 4000; 
        await new Promise(resolve => setTimeout(resolve, pacingDelay));
      }
    }

    return allEmbeddings;
  }
}

