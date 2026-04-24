import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { AiModule } from '../ai/ai.module';
import { SessionStoreService } from './session-store/session-store.service';

@Module({
  imports: [ConfigModule.forRoot(), AiModule],
  controllers: [ChatController],
  providers: [ChatService, SessionStoreService],
})
export class ChatModule {}

