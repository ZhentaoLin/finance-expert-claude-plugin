#!/usr/bin/env tsx
/**
 * Knowledge ingestion script for processing PDF textbooks
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { glob } from "glob";
import { ChromaClient, Collection } from "chromadb";
import pdfParse from "pdf-parse";
import { chunkText, chunkBySection, Chunk } from "./chunker.js";
import { generateEmbeddings, estimateCost } from "./embedder.js";

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface IngestionConfig {
  pdfPath: string;
  collection: string;
  chunkStrategy: "fixed" | "section";
  chunkSize?: number;
}

const CHROMA_HOST = process.env.CHROMA_HOST || "http://localhost:8000";

/**
 * Extract text from PDF file
 */
async function extractPdfText(pdfPath: string): Promise<string> {
  console.log(`Extracting text from: ${pdfPath}`);
  const dataBuffer = fs.readFileSync(pdfPath);
  const data = await pdfParse(dataBuffer);
  console.log(`  Pages: ${data.numpages}`);
  console.log(`  Characters: ${data.text.length.toLocaleString()}`);
  return data.text;
}

/**
 * Initialize ChromaDB client and collection
 */
async function getCollection(name: string): Promise<Collection> {
  const client = new ChromaClient({
    path: CHROMA_HOST,
  });

  // Try to get existing collection, create if doesn't exist
  try {
    const collection = await client.getOrCreateCollection({
      name,
      metadata: {
        description: `Finance textbook content for ${name}`,
        "hnsw:space": "cosine",
      },
    });
    return collection;
  } catch (error) {
    console.log(`Creating new collection: ${name}`);
    const collection = await client.createCollection({
      name,
      metadata: {
        description: `Finance textbook content for ${name}`,
        "hnsw:space": "cosine",
      },
    });
    return collection;
  }
}

/**
 * Ingest a single PDF into ChromaDB
 */
async function ingestPdf(config: IngestionConfig): Promise<void> {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`Ingesting: ${config.pdfPath}`);
  console.log(`Collection: ${config.collection}`);
  console.log(`Strategy: ${config.chunkStrategy}`);
  console.log(`${"=".repeat(60)}\n`);

  // Extract text
  const text = await extractPdfText(config.pdfPath);

  // Estimate cost before proceeding
  const costEstimate = estimateCost(text.length);
  console.log(`\nEstimated embedding cost: $${costEstimate.cost.toFixed(4)} (${costEstimate.tokens.toLocaleString()} tokens)`);

  // Chunk the text
  const sourceName = path.basename(config.pdfPath, ".pdf");
  let chunks: Chunk[];

  if (config.chunkStrategy === "section") {
    chunks = chunkBySection(text, sourceName);
  } else {
    chunks = chunkText(text, sourceName, { chunkSize: config.chunkSize || 1000 });
  }

  console.log(`Generated ${chunks.length} chunks`);

  // Preview first chunk
  if (chunks.length > 0) {
    console.log(`\nFirst chunk preview (${chunks[0].text.length} chars):`);
    console.log(`  ${chunks[0].text.substring(0, 200)}...`);
  }

  // Generate embeddings
  console.log("\nGenerating embeddings...");
  const embeddings = await generateEmbeddings(
    chunks.map((c) => c.text),
    50,
    (completed, total) => {
      process.stdout.write(`\r  Progress: ${completed}/${total} (${Math.round((completed / total) * 100)}%)`);
    }
  );
  console.log("\n  Embeddings generated!");

  // Store in ChromaDB
  console.log("\nStoring in ChromaDB...");
  const collection = await getCollection(config.collection);

  // Add in batches to avoid memory issues
  const batchSize = 100;
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batchChunks = chunks.slice(i, i + batchSize);
    const batchEmbeddings = embeddings.slice(i, i + batchSize);

    await collection.add({
      ids: batchChunks.map((c) => c.id),
      embeddings: batchEmbeddings.map((e) => e.embedding),
      documents: batchChunks.map((c) => c.text),
      metadatas: batchChunks.map((c) => c.metadata),
    });

    process.stdout.write(`\r  Stored: ${Math.min(i + batchSize, chunks.length)}/${chunks.length}`);
  }

  console.log("\n  Storage complete!");
  console.log(`\nCollection '${config.collection}' now has ${(await collection.count())} documents`);
}

/**
 * Main ingestion entry point
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help")) {
    console.log(`
Finance Expert Knowledge Ingestion

Usage:
  npx tsx src/knowledge/ingest.ts <pdf-path> [--collection <name>] [--strategy <fixed|section>]

Examples:
  npx tsx src/knowledge/ingest.ts ./textbooks/investments.pdf --collection investments
  npx tsx src/knowledge/ingest.ts ./textbooks/*.pdf --strategy section

Options:
  --collection <name>    Collection name (default: derived from filename)
  --strategy <type>      Chunking strategy: fixed or section (default: section)
  --chunk-size <n>       Chunk size for fixed strategy (default: 1000)

Environment:
  OPENAI_API_KEY         Required for embedding generation
  CHROMA_DB_PATH         ChromaDB storage path (default: ./data/chroma)
`);
    return;
  }

  // Parse arguments
  let pdfPaths: string[] = [];
  let collection: string | undefined;
  let strategy: "fixed" | "section" = "section";
  let chunkSize = 1000;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--collection" && args[i + 1]) {
      collection = args[++i];
    } else if (args[i] === "--strategy" && args[i + 1]) {
      strategy = args[++i] as "fixed" | "section";
    } else if (args[i] === "--chunk-size" && args[i + 1]) {
      chunkSize = parseInt(args[++i], 10);
    } else if (!args[i].startsWith("--")) {
      // Handle glob patterns
      const matches = await glob(args[i]);
      pdfPaths.push(...matches);
    }
  }

  if (pdfPaths.length === 0) {
    console.error("No PDF files found!");
    process.exit(1);
  }

  // Check for OpenAI API key
  if (!process.env.OPENAI_API_KEY) {
    console.error("Error: OPENAI_API_KEY environment variable is required");
    process.exit(1);
  }

  console.log(`Found ${pdfPaths.length} PDF(s) to process`);

  // Process each PDF
  for (const pdfPath of pdfPaths) {
    const collectionName = collection || deriveCollectionName(pdfPath);
    await ingestPdf({
      pdfPath,
      collection: collectionName,
      chunkStrategy: strategy,
      chunkSize,
    });
  }

  console.log("\n\nIngestion complete!");
}

/**
 * Derive collection name from filename
 */
function deriveCollectionName(pdfPath: string): string {
  const basename = path.basename(pdfPath, ".pdf").toLowerCase();

  if (basename.includes("invest")) return "investments";
  if (basename.includes("corporate") || basename.includes("corp")) return "corporate_finance";
  if (basename.includes("account")) return "accounting";
  if (basename.includes("tax")) return "taxation";

  // Clean up the name for ChromaDB (alphanumeric + underscore only)
  return basename.replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_");
}

main().catch(console.error);
