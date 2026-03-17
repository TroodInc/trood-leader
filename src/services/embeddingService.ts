import { prisma } from '../utils/prisma';
import { config } from '../utils/config';
import { getAggregatedMessages } from './messageService';

interface EmbeddingResponse {
  vector: number[];
}

async function callEmbeddingApi(text: string): Promise<number[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.embedding.timeoutMs);

  try {
    const response = await fetch(config.embedding.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Embedding API error: ${response.status}`);
    }

    const data = (await response.json()) as EmbeddingResponse;

    if (!Array.isArray(data.vector)) {
      throw new Error('Embedding API returned invalid vector');
    }

    return data.vector;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Embedding API timeout after ${config.embedding.timeoutMs}ms`);
    }

    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateEmbeddingForContact(contactId: string) {
  // Check if we already have an embedding with current version
  const existing = await prisma.embedding.findFirst({
    where: {
      contactId,
      version: config.embedding.version,
    },
  });

  if (existing) {
    return { skipped: true, embedding: existing };
  }

  // Get aggregated messages
  const combinedText = await getAggregatedMessages(contactId);

  if (!combinedText.trim()) {
    return { skipped: true, reason: 'no_messages' };
  }

  let vector: number[];

  try {
    vector = await callEmbeddingApi(combinedText);
  } catch (err) {
    console.error(`Failed to generate embedding for contact ${contactId}:`, err);
    return {
      skipped: true,
      reason: 'embedding_failed',
      error: (err as Error).message,
    };
  }

  // Store embedding
  const embedding = await prisma.embedding.create({
    data: {
      contactId,
      vector,
      version: config.embedding.version,
    },
  });

  return { skipped: false, embedding };
}

export async function generateEmbeddingsForAllContacts() {
  const contacts = await prisma.contact.findMany({
    select: { id: true },
  });

  const results = {
    processed: 0,
    skipped: 0,
    errors: [] as string[],
  };

  for (const contact of contacts) {
    try {
      const result = await generateEmbeddingForContact(contact.id);
      if (result.skipped) {
        results.skipped++;
      } else {
        results.processed++;
      }
    } catch (err) {
      results.errors.push(`${contact.id}: ${(err as Error).message}`);
    }
  }

  return results;
}
