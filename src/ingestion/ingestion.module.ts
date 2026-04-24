import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IngestionService } from './ingestion.service';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [ConfigModule.forRoot(), AiModule],
  providers: [IngestionService],
})
export class IngestionModule {}

