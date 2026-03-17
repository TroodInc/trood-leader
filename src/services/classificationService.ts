import { prisma } from '../utils/prisma';
import { ClassificationLabel } from '@prisma/client';
import { getAggregatedMessages } from './messageService';

interface ClassificationResult {
  label: ClassificationLabel;
  confidence: number;
}

function classifyText(text: string): ClassificationResult {
  const lowerText = text.toLowerCase();

  // Rule-based classification (MVP)
  if (lowerText.includes('invest') || lowerText.includes('funding') || lowerText.includes('portfolio')) {
    return { label: 'investor', confidence: 0.8 };
  }

  if (lowerText.includes('hire') || lowerText.includes('job') || lowerText.includes('position') || lowerText.includes('opportunity') || lowerText.includes('recruiting')) {
    return { label: 'recruiter', confidence: 0.75 };
  }

  if (lowerText.includes('service') || lowerText.includes('offer') || lowerText.includes('solution') || lowerText.includes('pricing')) {
    return { label: 'vendor', confidence: 0.7 };
  }

  if (lowerText.includes('startup') || lowerText.includes('founded') || lowerText.includes('building') || lowerText.includes('co-founder')) {
    return { label: 'founder', confidence: 0.65 };
  }

  return { label: 'other', confidence: 0.5 };
}

export async function classifyContact(contactId: string) {
  const combinedText = await getAggregatedMessages(contactId);

  if (!combinedText.trim()) {
    return { skipped: true, reason: 'no_messages' };
  }

  const { label, confidence } = classifyText(combinedText);

  const classification = await prisma.classification.create({
    data: {
      contactId,
      label,
      confidence,
    },
  });

  return { skipped: false, classification };
}

export async function classifyAllContacts() {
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
      const result = await classifyContact(contact.id);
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
