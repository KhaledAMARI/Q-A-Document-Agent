import { google } from '@ai-sdk/google';
import { streamText, generateObject } from 'ai';
import { z } from 'zod';
import 'dotenv/config';

async function test() {
  const model = google('gemini-2.0-flash');

  console.log('Testing streamText...');
  const result = await streamText({
    model,
    prompt: 'Say hi',
  });
  const text = await result.text;
  console.log('Response:', text);

  console.log('Testing generateObject...');
  const obj = await generateObject({
    model,
    schema: z.object({ greeting: z.string() }),
    prompt: 'Say hi in JSON',
  });
  console.log('Object:', JSON.stringify(obj.object));
}

test().catch(e => console.error(e));
