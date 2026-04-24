import { Pinecone } from '@pinecone-database/pinecone';
import 'dotenv/config';

async function test() {
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY || '' });
  const index = pc.index(process.env.PINECONE_INDEX || '');
  
  try {
    console.log('Querying Pinecone...');
    const result = await index.query({
      vector: new Array(768).fill(0),
      topK: 1,
      includeMetadata: true
    });
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (e: any) {
    console.error('Error:', e.message);
    console.error('Full Error:', JSON.stringify(e, null, 2));
  }
}

test();
