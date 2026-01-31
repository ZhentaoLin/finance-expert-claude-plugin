/**
 * Knowledge search tools using ChromaDB
 */

import { ChromaClient, Collection, IncludeEnum } from "chromadb";
import path from "path";
import { fileURLToPath } from "url";
import { generateEmbedding } from "../knowledge/embedder.js";

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CHROMA_HOST = process.env.CHROMA_HOST || "http://localhost:8000";

let chromaClient: ChromaClient | null = null;

function getChromaClient(): ChromaClient {
  if (!chromaClient) {
    chromaClient = new ChromaClient({
      path: CHROMA_HOST,
    });
  }
  return chromaClient;
}

export interface SearchResult {
  id: string;
  text: string;
  source: string;
  chapter?: string;
  section?: string;
  score: number;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  totalResults: number;
  collections: string[];
}

/**
 * Search knowledge base across one or more collections
 */
export async function searchKnowledge(
  query: string,
  collections?: string[],
  limit: number = 5
): Promise<SearchResponse> {
  const client = getChromaClient();
  const targetCollections = collections || ["investments", "corporate_finance", "accounting"];

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(query);

  const allResults: SearchResult[] = [];

  // Search each collection
  for (const collectionName of targetCollections) {
    try {
      const collection = await client.getOrCreateCollection({ name: collectionName });

      const results = await collection.query({
        queryEmbeddings: [queryEmbedding.embedding],
        nResults: limit,
        include: [IncludeEnum.Documents, IncludeEnum.Metadatas, IncludeEnum.Distances],
      });

      if (results.documents && results.documents[0]) {
        results.documents[0].forEach((doc, idx) => {
          const metadata = results.metadatas?.[0]?.[idx] as Record<string, unknown> | undefined;
          const distance = results.distances?.[0]?.[idx] ?? 1;

          allResults.push({
            id: results.ids[0][idx],
            text: doc || "",
            source: (metadata?.source as string) || collectionName,
            chapter: metadata?.chapter as string | undefined,
            section: metadata?.section as string | undefined,
            // Convert distance to similarity score (cosine distance: lower is better)
            score: 1 - distance,
          });
        });
      }
    } catch (error) {
      // Collection might not exist yet
      console.error(`Warning: Could not search collection '${collectionName}':`, error);
    }
  }

  // Sort by score (highest first) and take top results
  allResults.sort((a, b) => b.score - a.score);
  const topResults = allResults.slice(0, limit);

  return {
    query,
    results: topResults,
    totalResults: allResults.length,
    collections: targetCollections,
  };
}

/**
 * Get detailed explanation of a concept
 */
export async function explainConcept(
  concept: string,
  depth: "brief" | "detailed" | "comprehensive" = "detailed"
): Promise<{
  concept: string;
  explanation: string;
  sources: string[];
  relatedConcepts?: string[];
}> {
  // Adjust limit based on depth
  const limit = depth === "brief" ? 2 : depth === "detailed" ? 5 : 10;

  // Search for the concept with different query formulations
  const queries = [
    `What is ${concept}`,
    `${concept} definition explanation`,
    `${concept} formula calculation`,
  ];

  const allResults: SearchResult[] = [];

  for (const query of queries) {
    const response = await searchKnowledge(query, undefined, limit);
    allResults.push(...response.results);
  }

  // Deduplicate by ID
  const seen = new Set<string>();
  const uniqueResults = allResults.filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });

  // Sort by score and take top results
  uniqueResults.sort((a, b) => b.score - a.score);
  const topResults = uniqueResults.slice(0, limit);

  // Combine texts for explanation
  const explanation = topResults.map((r) => r.text).join("\n\n---\n\n");

  // Extract unique sources
  const sources = [...new Set(topResults.map((r) => `${r.source}${r.chapter ? ` - ${r.chapter}` : ""}`))];

  return {
    concept,
    explanation,
    sources,
  };
}

/**
 * Get decision framework for a scenario
 */
export async function getFramework(scenario: string): Promise<{
  scenario: string;
  framework: string;
  steps: string[];
  sources: string[];
}> {
  // Search for framework-related content
  const queries = [
    `${scenario} framework steps process`,
    `How to ${scenario} decision`,
    `${scenario} analysis methodology`,
  ];

  const allResults: SearchResult[] = [];

  for (const query of queries) {
    const response = await searchKnowledge(query, undefined, 5);
    allResults.push(...response.results);
  }

  // Deduplicate and sort
  const seen = new Set<string>();
  const uniqueResults = allResults
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const framework = uniqueResults.map((r) => r.text).join("\n\n---\n\n");
  const sources = [...new Set(uniqueResults.map((r) => `${r.source}${r.chapter ? ` - ${r.chapter}` : ""}`))];

  // Try to extract numbered steps from the content
  const stepPattern = /(?:Step\s*)?(\d+)[.:)]\s*([^\n.]+)/gi;
  const steps: string[] = [];
  let match;

  for (const result of uniqueResults) {
    while ((match = stepPattern.exec(result.text)) !== null) {
      const step = `${match[1]}. ${match[2].trim()}`;
      if (!steps.includes(step)) {
        steps.push(step);
      }
    }
  }

  // Sort steps by number
  steps.sort((a, b) => {
    const numA = parseInt(a.match(/^(\d+)/)?.[1] || "0", 10);
    const numB = parseInt(b.match(/^(\d+)/)?.[1] || "0", 10);
    return numA - numB;
  });

  return {
    scenario,
    framework,
    steps: steps.length > 0 ? steps : ["No numbered steps found. See framework text for guidance."],
    sources,
  };
}

/**
 * List available collections
 */
export async function listCollections(): Promise<string[]> {
  const client = getChromaClient();
  const collections = await client.listCollections();
  return collections.map((c: { name: string } | string) => typeof c === "string" ? c : c.name);
}

/**
 * Get collection statistics
 */
export async function getCollectionStats(
  collectionName: string
): Promise<{ name: string; count: number; metadata: Record<string, unknown> }> {
  const client = getChromaClient();
  const collection = await client.getOrCreateCollection({ name: collectionName });
  const count = await collection.count();

  return {
    name: collectionName,
    count,
    metadata: collection.metadata || {},
  };
}
