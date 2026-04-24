import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { EmbeddingService } from '../ai/embedding/embedding.service';
import { VectorService } from '../ai/vector/vector.service';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private embeddingService: EmbeddingService,
    private vectorService: VectorService,
  ) {}

  async ingest(urls: string[]) {
    this.logger.log(`🚀 Starting ingestion for ${urls.length} URLs...`);
    
    for (const [index, url] of urls.entries()) {
      try {
        this.logger.log(`[${index + 1}/${urls.length}] Processing ${url}...`);
        const { title, text } = await this.scrapeWikipedia(url);
        const chunks = this.splitText(text, 1000, 200);
        
        this.logger.log(`📄 Generated ${chunks.length} chunks for "${title}". Starting embedding...`);
        
        // embedMany now handles sub-batching and pacing internally
        const embeddings = await this.embeddingService.embedMany(chunks);
        
        this.logger.log(`🧠 Embeddings generated. Upserting ${embeddings.length} vectors to Pinecone...`);
        
        const vectors = chunks.map((chunk: string, i: number) => ({
          id: `${Buffer.from(url).toString('base64')}-${i}`,
          values: embeddings[i],
          metadata: {
            sourceTitle: title,
            sourceUrl: url,
            text: chunk,
            chunkIndex: i,
          },
        }));

        await this.vectorService.upsert(vectors);
        this.logger.log(`✅ Successfully ingested: ${title}`);
        
        // 10 second delay between documents to be extra safe with free tier limits
        if (index < urls.length - 1) {
          const docDelay = 10000;
          this.logger.log(`Waiting ${docDelay/1000}s before next document...`);
          await new Promise(resolve => setTimeout(resolve, docDelay));
        }
      } catch (error) {
        this.logger.error(`❌ Failed to ingest ${url}: ${error.message}`);
      }
    }
    this.logger.log('🏁 Ingestion process completed.');
  }

  private async scrapeWikipedia(url: string): Promise<{ title: string; text: string }> {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'TappzChallengeBot/1.0 (contact@example.com)',
      },
    });
    const $ = cheerio.load(data);

    
    const title = $('#firstHeading').text();
    // Remove scripts, styles, and navigation
    $('script, style, .navbox, .reflist, .reference').remove();
    
    const text = $('#mw-content-text p')
      .map((_: number, el: any) => $(el).text())
      .get()
      .join('\n')
      .replace(/\s+/g, ' ')
      .trim();

    return { title, text };
  }

  private splitText(text: string, chunkSize: number, chunkOverlap: number): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;
      
      if (end < text.length) {
        // Find the last sentence end or space within the chunk
        const lastPeriod = text.lastIndexOf('. ', end);
        const lastSpace = text.lastIndexOf(' ', end);
        
        if (lastPeriod > start + chunkOverlap) {
          end = lastPeriod + 1;
        } else if (lastSpace > start + chunkOverlap) {
          end = lastSpace;
        }
      }

      chunks.push(text.slice(start, end).trim());
      start = end - chunkOverlap;
      
      // Safety check to avoid infinite loops if overlap is too big or chunk too small
      if (start < 0) start = 0;
      if (end <= start) break; 
    }

    return chunks.filter(c => c.length > 50); // Filter out tiny fragments
  }
}

