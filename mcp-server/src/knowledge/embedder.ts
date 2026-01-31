/**
 * Embedding generation using OpenAI API
 */

import OpenAI from "openai";

// text-embedding-3-small has 8192 token limit
// Some tokens are only 1-2 chars, so be conservative: ~2.5 chars/token = 20000 chars
// Use 15000 to be really safe
const MAX_TEXT_LENGTH = 15000;

let openaiClient: OpenAI | null = null;

/**
 * Split text into chunks that fit within token limits (preserves all content)
 */
function splitTextIfNeeded(text: string): string[] {
  if (text.length <= MAX_TEXT_LENGTH) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= MAX_TEXT_LENGTH) {
      chunks.push(remaining);
      break;
    }

    // Find a good break point (paragraph, sentence, or word boundary)
    let breakPoint = MAX_TEXT_LENGTH;

    // Try to break at paragraph
    const paragraphBreak = remaining.lastIndexOf('\n\n', MAX_TEXT_LENGTH);
    if (paragraphBreak > MAX_TEXT_LENGTH * 0.5) {
      breakPoint = paragraphBreak + 2;
    } else {
      // Try to break at sentence
      const sentenceBreak = remaining.lastIndexOf('. ', MAX_TEXT_LENGTH);
      if (sentenceBreak > MAX_TEXT_LENGTH * 0.5) {
        breakPoint = sentenceBreak + 2;
      } else {
        // Break at word boundary
        const wordBreak = remaining.lastIndexOf(' ', MAX_TEXT_LENGTH);
        if (wordBreak > MAX_TEXT_LENGTH * 0.5) {
          breakPoint = wordBreak + 1;
        }
      }
    }

    chunks.push(remaining.substring(0, breakPoint).trim());
    remaining = remaining.substring(breakPoint).trim();
  }

  return chunks;
}

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is required for embedding generation");
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

export interface EmbeddingResult {
  text: string;
  embedding: number[];
  tokens: number;
}

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(text: string): Promise<EmbeddingResult> {
  const client = getOpenAIClient();
  const chunks = splitTextIfNeeded(text);

  if (chunks.length === 1) {
    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: chunks[0],
    });

    return {
      text,
      embedding: response.data[0].embedding,
      tokens: response.usage.total_tokens,
    };
  }

  // For long texts, embed each chunk and average the embeddings
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: chunks,
  });

  // Average the embeddings
  const embeddingLength = response.data[0].embedding.length;
  const avgEmbedding = new Array(embeddingLength).fill(0);

  for (const item of response.data) {
    for (let i = 0; i < embeddingLength; i++) {
      avgEmbedding[i] += item.embedding[i];
    }
  }

  for (let i = 0; i < embeddingLength; i++) {
    avgEmbedding[i] /= response.data.length;
  }

  return {
    text,
    embedding: avgEmbedding,
    tokens: response.usage.total_tokens,
  };
}

/**
 * Generate embeddings for multiple texts in batches
 */
export async function generateEmbeddings(
  texts: string[],
  batchSize: number = 100,
  onProgress?: (completed: number, total: number) => void
): Promise<EmbeddingResult[]> {
  const client = getOpenAIClient();
  const results: EmbeddingResult[] = [];
  let totalTokens = 0;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batchTexts = texts.slice(i, i + batchSize);

    // Process each text - split if needed, embed, then average if split
    for (const originalText of batchTexts) {
      const chunks = splitTextIfNeeded(originalText);

      const response = await client.embeddings.create({
        model: "text-embedding-3-small",
        input: chunks,
      });

      totalTokens += response.usage.total_tokens;

      if (chunks.length === 1) {
        results.push({
          text: originalText,
          embedding: response.data[0].embedding,
          tokens: response.usage.total_tokens,
        });
      } else {
        // Average embeddings for split texts
        const embeddingLength = response.data[0].embedding.length;
        const avgEmbedding = new Array(embeddingLength).fill(0);

        for (const item of response.data) {
          for (let j = 0; j < embeddingLength; j++) {
            avgEmbedding[j] += item.embedding[j];
          }
        }

        for (let j = 0; j < embeddingLength; j++) {
          avgEmbedding[j] /= response.data.length;
        }

        results.push({
          text: originalText,
          embedding: avgEmbedding,
          tokens: response.usage.total_tokens,
        });
      }
    }

    if (onProgress) {
      onProgress(Math.min(i + batchSize, texts.length), texts.length);
    }

    // Rate limiting - wait a bit between batches
    if (i + batchSize < texts.length) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  return results;
}

/**
 * Estimate embedding cost
 */
export function estimateCost(characterCount: number): { tokens: number; cost: number } {
  // Rough estimate: 1 token ≈ 4 characters
  const estimatedTokens = Math.ceil(characterCount / 4);
  // text-embedding-3-small: $0.02 per 1M tokens
  const cost = (estimatedTokens / 1_000_000) * 0.02;

  return {
    tokens: estimatedTokens,
    cost: Math.round(cost * 10000) / 10000, // Round to 4 decimal places
  };
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Embeddings must have the same dimension");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
