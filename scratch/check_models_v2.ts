import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

async function listModels() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  const genAI = new GoogleGenerativeAI(apiKey!);
  
  try {
    // There is no direct listModels in the JS SDK? 
    // Wait, let's just try the names.
    const models = [
      'gemini-embedding-001',
      'text-embedding-004',
      'models/text-embedding-004',
      'models/gemini-embedding-001'
    ];

    for (const m of models) {
      try {
        const model = genAI.getGenerativeModel({ model: m });
        await model.embedContent("test");
        console.log(`✅ ${m} works!`);
      } catch (e) {
        console.log(`❌ ${m} failed: ${e.message}`);
      }
    }
  } catch (e) {
    console.error("Error:", e.message);
  }
}

listModels();
