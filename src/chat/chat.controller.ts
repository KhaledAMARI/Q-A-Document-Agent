import { Controller, Post, Body, Res, HttpStatus } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(
    @Body() body: { message: string; sessionId: string },
    @Res() res: FastifyReply,
  ) {
    const { message, sessionId } = body;
    
    const result = await this.chatService.chat(message, sessionId);

    // Set the appropriate headers for streaming
    res.raw.setHeader('Content-Type', 'text/plain; charset=utf-8');
    
    return result.pipeTextStreamToResponse(res.raw);
  }
}

