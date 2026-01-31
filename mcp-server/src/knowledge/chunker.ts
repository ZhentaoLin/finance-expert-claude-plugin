/**
 * Text chunking strategies for finance textbook content
 */

export interface Chunk {
  id: string;
  text: string;
  metadata: {
    source: string;
    chapter?: string;
    section?: string;
    page?: number;
    type: "text" | "formula" | "example" | "definition";
  };
}

export interface ChunkingOptions {
  chunkSize: number;
  chunkOverlap: number;
  preserveFormulas: boolean;
  preserveHeaders: boolean;
}

const DEFAULT_OPTIONS: ChunkingOptions = {
  chunkSize: 2000,  // Larger chunks OK - embedder will split if needed
  chunkOverlap: 200,
  preserveFormulas: true,
  preserveHeaders: true,
};

/**
 * Detect and extract formulas from text
 */
function extractFormulas(text: string): { formulas: string[]; textWithPlaceholders: string } {
  const formulas: string[] = [];
  let textWithPlaceholders = text;

  // Match common formula patterns
  const formulaPatterns = [
    // LaTeX-style formulas
    /\$\$[\s\S]*?\$\$/g,
    /\$[^$]+\$/g,
    // Equation markers
    /(?:Equation|Formula|E\[).*?(?:\]|=.*?[)\n])/gi,
    // NPV, IRR, etc. formulas
    /(?:NPV|IRR|WACC|CAPM|PV|FV)\s*=\s*[^\n]+/gi,
  ];

  formulaPatterns.forEach((pattern) => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach((match, i) => {
        formulas.push(match);
        textWithPlaceholders = textWithPlaceholders.replace(match, `[FORMULA_${formulas.length - 1}]`);
      });
    }
  });

  return { formulas, textWithPlaceholders };
}

/**
 * Detect chapter and section headers
 */
function detectHeaders(text: string): { chapter?: string; section?: string } {
  const chapterMatch = text.match(/^(?:Chapter|CHAPTER)\s*(\d+)[:\s]*(.+?)(?:\n|$)/im);
  const sectionMatch = text.match(/^(?:\d+\.\d+|\d+\s*[-–]\s*\d+)[:\s]*(.+?)(?:\n|$)/im);

  return {
    chapter: chapterMatch ? `Chapter ${chapterMatch[1]}: ${chapterMatch[2].trim()}` : undefined,
    section: sectionMatch ? sectionMatch[1].trim() : undefined,
  };
}

/**
 * Detect content type based on patterns
 */
function detectContentType(text: string): "text" | "formula" | "example" | "definition" {
  const lowerText = text.toLowerCase();

  if (/(?:example|illustration|case study)[\s:]/i.test(text)) {
    return "example";
  }
  if (/(?:definition|defined as|is defined)[\s:]/i.test(text)) {
    return "definition";
  }
  if (/(?:formula|equation|=.*[*/+-])/i.test(text)) {
    return "formula";
  }
  return "text";
}

/**
 * Split text into sentences for cleaner chunk boundaries
 */
function splitIntoSentences(text: string): string[] {
  // Split on sentence boundaries but preserve abbreviations
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z])/);
  return sentences.filter((s) => s.trim().length > 0);
}

/**
 * Main chunking function
 */
export function chunkText(
  text: string,
  source: string,
  options: Partial<ChunkingOptions> = {}
): Chunk[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const chunks: Chunk[] = [];

  // Clean the text
  let cleanedText = text
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Extract formulas if needed
  let formulas: string[] = [];
  if (opts.preserveFormulas) {
    const extracted = extractFormulas(cleanedText);
    formulas = extracted.formulas;
    // Keep formulas inline for context
  }

  // Split into paragraphs
  const paragraphs = cleanedText.split(/\n\n+/);

  let currentChunk = "";
  let currentHeaders = detectHeaders(cleanedText);
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    // Check for header updates
    const headerUpdate = detectHeaders(paragraph);
    if (headerUpdate.chapter) currentHeaders.chapter = headerUpdate.chapter;
    if (headerUpdate.section) currentHeaders.section = headerUpdate.section;

    // If adding this paragraph would exceed chunk size, save current chunk
    if (currentChunk.length + paragraph.length > opts.chunkSize && currentChunk.length > 0) {
      chunks.push({
        id: `${source.replace(/[^a-zA-Z0-9]/g, "_")}_chunk_${chunkIndex}`,
        text: currentChunk.trim(),
        metadata: {
          source,
          chapter: currentHeaders.chapter,
          section: currentHeaders.section,
          type: detectContentType(currentChunk),
        },
      });

      // Start new chunk with overlap
      const sentences = splitIntoSentences(currentChunk);
      const overlapSentences: string[] = [];
      let overlapLength = 0;

      for (let i = sentences.length - 1; i >= 0 && overlapLength < opts.chunkOverlap; i--) {
        overlapSentences.unshift(sentences[i]);
        overlapLength += sentences[i].length;
      }

      currentChunk = overlapSentences.join(" ") + "\n\n";
      chunkIndex++;
    }

    currentChunk += paragraph + "\n\n";
  }

  // Save final chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      id: `${source.replace(/[^a-zA-Z0-9]/g, "_")}_chunk_${chunkIndex}`,
      text: currentChunk.trim(),
      metadata: {
        source,
        chapter: currentHeaders.chapter,
        section: currentHeaders.section,
        type: detectContentType(currentChunk),
      },
    });
  }

  return chunks;
}

/**
 * Chunk by semantic sections (chapters/sections)
 */
export function chunkBySection(text: string, source: string): Chunk[] {
  const chunks: Chunk[] = [];

  // Split by chapter headers
  const chapterPattern = /(?=(?:Chapter|CHAPTER)\s*\d+)/gi;
  const chapters = text.split(chapterPattern).filter((c) => c.trim().length > 0);

  chapters.forEach((chapter, chapterIdx) => {
    const headers = detectHeaders(chapter);

    // Further split by sections within chapter
    const sectionPattern = /(?=\n\d+\.\d+\s)/g;
    const sections = chapter.split(sectionPattern).filter((s) => s.trim().length > 0);

    sections.forEach((section, sectionIdx) => {
      const sectionHeaders = detectHeaders(section);

      // If section is too long, further chunk it
      if (section.length > 2000) {
        const subChunks = chunkText(section, source, { chunkSize: 1500, chunkOverlap: 200 });
        subChunks.forEach((subChunk, i) => {
          chunks.push({
            ...subChunk,
            id: `${source.replace(/[^a-zA-Z0-9]/g, "_")}_ch${chapterIdx}_sec${sectionIdx}_${i}`,
            metadata: {
              ...subChunk.metadata,
              chapter: headers.chapter || sectionHeaders.chapter,
              section: sectionHeaders.section,
            },
          });
        });
      } else {
        chunks.push({
          id: `${source.replace(/[^a-zA-Z0-9]/g, "_")}_ch${chapterIdx}_sec${sectionIdx}`,
          text: section.trim(),
          metadata: {
            source,
            chapter: headers.chapter || sectionHeaders.chapter,
            section: sectionHeaders.section,
            type: detectContentType(section),
          },
        });
      }
    });
  });

  return chunks.length > 0 ? chunks : chunkText(text, source);
}

/**
 * Extract key definitions and create dedicated chunks
 */
export function extractDefinitions(text: string, source: string): Chunk[] {
  const definitions: Chunk[] = [];

  // Pattern for definitions
  const defPatterns = [
    /([A-Z][a-zA-Z\s]+(?:Ratio|Rate|Return|Value|Model|Theory|Principle))\s*(?:is defined as|refers to|is)\s*([^.]+\.)/gi,
    /(?:Definition[:\s]+)?([A-Z][a-zA-Z\s]+):\s*([^.]+\.)/g,
  ];

  let defIndex = 0;
  defPatterns.forEach((pattern) => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      definitions.push({
        id: `${source.replace(/[^a-zA-Z0-9]/g, "_")}_def_${defIndex}`,
        text: `${match[1].trim()}: ${match[2].trim()}`,
        metadata: {
          source,
          type: "definition",
        },
      });
      defIndex++;
    }
  });

  return definitions;
}
