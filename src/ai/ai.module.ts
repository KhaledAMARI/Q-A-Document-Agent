import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmbeddingService } from './embedding/embedding.service';
import { VectorService } from './vector/vector.service';

@Module({
  imports: [ConfigModule],
  providers: [EmbeddingService, VectorService],
  exports: [EmbeddingService, VectorService],
})
export class AiModule {}

