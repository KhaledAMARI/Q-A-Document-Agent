import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

async function test() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');
  const model = genAI.getGenerativeModel({ model: 'gemini-embedding-001' });
  
  const result = await model.embedContent('Hello world');
  console.log('Dimension:', result.embedding.values.length);
}

test();
