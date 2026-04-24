import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pinecone, Index } from '@pinecone-database/pinecone';

@Injectable()
export class VectorService implements OnModuleInit {
  private pc: Pinecone;
  private index: Index;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const apiKey = this.configService.get<string>('PINECONE_API_KEY') || process.env.PINECONE_API_KEY;
    const indexName = this.configService.get<string>('PINECONE_INDEX') || process.env.PINECONE_INDEX;
    
    console.log(`🔍 VectorService Init: Key=${apiKey ? 'YES' : 'NO'}, Index=${indexName}`);

    if (!apiKey || !indexName) {
      console.error('❌ VectorService: Missing PINECONE_API_KEY or PINECONE_INDEX');
      return;
    }


    this.pc = new Pinecone({ apiKey });
    
    try {
      const indexes = await this.pc.listIndexes();
      const indexExists = indexes.indexes?.some(idx => idx.name === indexName);
      
      if (!indexExists) {
        console.warn(`⚠️ Pinecone index "${indexName}" not found. Please create it with 768 dimensions (Cosine).`);
      }
      
      this.index = this.pc.index(indexName);
    } catch (error) {
      console.error('❌ Failed to connect to Pinecone:', error.message);
    }
  }


  async upsert(vectors: any[]) {
    await this.index.upsert({ records: vectors });
  }

  async query(vector: number[], topK: number = 5, filter?: Record<string, any>) {
    try {
      const result = await this.index.query({
        vector,
        topK,
        filter,
        includeMetadata: true,
      });
      return result.matches;
    } catch (error: any) {
      console.error('❌ VectorService Query Failed:', error.message);
      throw error;
    }
  }

}

