import { Pinecone } from '@pinecone-database/pinecone';
import 'dotenv/config';

async function checkStats() {
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY || '' });
  const index = pc.index(process.env.PINECONE_INDEX || '');
  
  try {
    const stats = await index.describeIndexStats();
    console.log('Index Stats:', JSON.stringify(stats, null, 2));
  } catch (e: any) {
    console.error('Error:', e.message);
  }
}

checkStats();
