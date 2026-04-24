# AI Document Q&A Agent

This project implements an intelligent Q&A agent that answers questions over a corpus of Space Exploration documents using RAG (Retrieval-Augmented Generation). It uses NestJS with the Fastify adapter, Vercel AI SDK, Google Gemini models, and Pinecone as the vector database.

## 🚀 Setup Instructions

1. **Install Dependencies**
   ```bash
   pnpm install
   ```

2. **Environment Variables**
   Create a `.env` file in the root directory based on `.env.example`:
   ```env
   GOOGLE_AI_API_KEY=your_gemini_api_key
   PINECONE_API_KEY=your_pinecone_api_key
   PINECONE_INDEX=your_pinecone_index_name
   ```

3. **Run Ingestion**
   Ingests 30 Wikipedia articles on Space Exploration, chunks them, generates embeddings, and upserts them to Pinecone.
   ```bash
   pnpm run ingest
   ```

4. **Run the Server**
   ```bash
   pnpm run start:dev
   ```

5. **Run Evaluation**
   Evaluates the pipeline using LLM-as-judge against 10 test cases.
   ```bash
   pnpm run evaluate
   ```

---

## 🏗️ Architecture Overview

The system is built on **NestJS** utilizing the **Fastify** adapter for high performance. It follows a modular structure:

- **Ingestion Pipeline (`IngestionModule`)**:
  - Scrapes 30 Wikipedia pages using `cheerio`.
  - Cleans and chunks the text (1000 characters chunk size, 200 overlap).
  - Uses Google's `gemini-embedding-001` to generate vector representations.
  - Upserts vectors and metadata into Pinecone.
  - Includes robust retry logic and pacing to handle Google API Free Tier rate limits (15 RPM).

- **Chat & Retrieval Pipeline (`ChatModule`)**:
  - **Memory/Context:** Uses a sliding window (last 10 messages) stored in-memory per session (`SessionStoreService`).
  - **Query Rewriting:** Uses the LLM to rewrite the user's question into a standalone query based on conversation history before retrieval.
  - **Vector Search:** Embeds the standalone query and retrieves the top 5 most relevant chunks from Pinecone.
  - **Generation:** Uses Vercel AI SDK's `streamText` combined with `gemini-flash-latest` to generate an answer grounded in the retrieved context.
  - **Structured Citations:** Uses `generateObject` with Zod schemas to extract structured citations from the generated response.

---

## 🧠 Technical & Architectural Choices

### 1. RAG Architecture & Data Design
- **Chunking Strategy**: Documents are scraped and cleaned, then split using a chunk size of 1000 characters with a 200-character overlap. This size was chosen to provide the LLM with enough continuous context to understand complex topics without exceeding token limits during retrieval. The overlap ensures that critical context isn't lost across paragraph or sentence boundaries.
- **Namespace/Collection Design**: All documents are stored in a single Pinecone index since the topic (Space Exploration) is cohesive. Vector IDs are generated using a base64 encoding of the source URL combined with the chunk index. This makes it trivial to filter or delete specific documents in the future while preventing ID collisions.

### 2. Prompt Engineering & Reasoning
The system prompt (located in \`src/prompts/system-prompt.ts\`) is designed with strict boundaries to ensure high-quality RAG outputs:
- **Role Definition**: Sets the persona as a "highly knowledgeable AI Space Exploration Assistant."
- **Strict Grounding Guardrails**: Explicitly instructs the model to reply with a standardized refusal ("I'm sorry, but I don't have enough information...") if the answer cannot be found in the provided context. This prevents hallucinations on out-of-scope questions.
- **Few-Shot Citation Examples**: Provides concrete examples of how to correctly format inline citations (e.g., \`[1][2]\`). This dramatically improves the model's consistency in citing sources compared to zero-shot instructions.

### 3. LLM & Embedding Provider: Google Gemini (\`gemini-flash-latest\` & \`gemini-embedding-001\`)
- **Reasoning**: Gemini provides excellent performance and a generous Free Tier (15 RPM), making it ideal for a zero-cost challenge. \`gemini-flash-latest\` is extremely fast for both generation and query rewriting, which is crucial for a responsive chat UX.
- **Trade-offs**: The 15 RPM limit requires careful implementation of exponential backoff and pacing, particularly during the \`ingest\` and \`evaluate\` phases where batch requests are common.

### 4. Vector Database: Pinecone
- **Reasoning**: Pinecone's Serverless tier offers a free, fully-managed vector database that integrates seamlessly with TypeScript. It provides fast similarity search out of the box without the overhead of managing local infrastructure.
- **Trade-offs**: Network latency for remote DB calls versus a local DB like Chroma.

### 5. Framework & SDK: NestJS (Fastify) + Vercel AI SDK
- **Reasoning**: NestJS enforces a clean, dependency-injected architecture, keeping the codebase organized. Fastify provides higher throughput than Express. The Vercel AI SDK standardizes streaming (\`streamText\`) and structured data generation (\`generateObject\`), abstracting away provider-specific boilerplate.

---

## 📊 Evaluation Results Analysis

The evaluation harness uses LLM-as-a-judge to score answers on **Relevance** (1-5) and **Groundedness** (1-5) and programmatically checks for inline citations.

**Summary of Results (`evaluation-results.json`):**
- **Average Relevance:** 4.6 / 5.0
- **Average Groundedness:** 4.1 / 5.0
- **Citation Accuracy:** 90% Pass (9/10)

**Key Observations:**
1. **High Factual Accuracy**: For direct historical and scientific questions (e.g., Apollo missions, James Webb Telescope), the model achieved perfect scores (5/5) in both relevance and groundedness.
2. **Handling Complex Multi-hop/Follow-ups**: The query rewriting effectively contextualized ambiguous follow-up questions (e.g., "Tell me about its engine" successfully linked to Starship context).
3. **Out-of-Scope Handling**: In test case #10 ("What is the capital of France?"), the system rightly refused to answer because it wasn't in the provided space exploration context. The LLM-as-judge gave this a 1/5, highlighting an interesting edge case where "refusal to answer" is penalized by a generic judge prompt, even though it's the *correct* behavior for a strict closed-domain RAG system.
4. **Temporal Hallucinations**: In test case #8 regarding Voyager 1, the model scored lower on groundedness (2/5) because it discussed future anticipated events as if they had already occurred. This indicates that while the context retrieval was relevant, the LLM occasionally conflated current dates with projected timelines in the retrieved Wikipedia articles.
