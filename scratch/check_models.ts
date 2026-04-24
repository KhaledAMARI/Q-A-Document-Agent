import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

async function listModels() {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  const genAI = new GoogleGenerativeAI(apiKey!);
  
  try {
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent("test");
    console.log("✅ text-embedding-004 works!");
  } catch (e) {
    console.error("❌ text-embedding-004 failed:", e.message);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'embedding-001' });
    const result = await model.embedContent("test");
    console.log("✅ embedding-001 works!");
  } catch (e) {
    console.error("❌ embedding-001 failed:", e.message);
  }
}

listModels();
