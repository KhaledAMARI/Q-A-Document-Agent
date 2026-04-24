import 'dotenv/config';
import { NestFactory } from '@nestjs/core';

import { ChatModule } from './chat/chat.module';
import { ChatService } from './chat/chat.service';
import * as fs from 'fs';
import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(ChatModule);
  await app.init();
  const chatService = app.get(ChatService);
  const googleModel = google('gemini-flash-latest');

  const testCases = JSON.parse(fs.readFileSync('./test-cases.json', 'utf-8'));
  const results = [];

  console.log('🧪 Starting evaluation of 10 test cases...\n');

  for (const testCase of testCases) {
    console.log(`Running Test #${testCase.id}: ${testCase.question}`);
    
    // Rate limit protection for Free Tier (15 RPM)
    // We need more time because each loop makes TWO requests (Chat + Judge)
    // 15s delay = 4 loops/min = 8 requests/min (Safe)
    await new Promise(resolve => setTimeout(resolve, 20000));

    const sessionId = `eval-session-${testCase.id}`;
    const result = await chatService.chat(testCase.question, sessionId);
    const text = await result.text;

    // LLM-as-judge scoring
    const evalResult = await generateObject({
      model: googleModel,
      schema: z.object({
        relevance: z.number().min(1).max(5),
        groundedness: z.number().min(1).max(5),
        reasoning: z.string(),
      }),
      prompt: `Evaluate the following AI response based on the question.
      
      Question: ${testCase.question}
      AI Response: ${text}
      
      Score 1-5 for:
      - Relevance: Does it answer the question?
      - Groundedness: Is it factually sound (assuming the assistant only knows what it said)?
      
      Provide reasoning.`,
    });

    const citationAccuracy = text.includes('[') && text.includes(']') ? 'Pass' : 'Fail';

    results.push({
      id: testCase.id,
      question: testCase.question,
      relevance: evalResult.object.relevance,
      groundedness: evalResult.object.groundedness,
      citations: citationAccuracy,
      reasoning: evalResult.object.reasoning,
    });
  }

  console.table(results.map(r => ({
    ID: r.id,
    Score: `${r.relevance}/5`,
    Grounded: `${r.groundedness}/5`,
    Citations: r.citations,
  })));

  fs.writeFileSync('./evaluation-results.json', JSON.stringify(results, null, 2));
  console.log('\n✅ Evaluation complete! Results saved to evaluation-results.json');
  
  await app.close();
}

bootstrap().catch((err: Error) => {
  console.error('❌ Evaluation failed:', err);
  process.exit(1);
});
