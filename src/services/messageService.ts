import { prisma } from '../utils/prisma';
import { Direction } from '@prisma/client';
import { config } from '../utils/config';

interface CreateMessageInput {
  contactId: string;
  direction: Direction;
  subject?: string | null;
  body?: string | null;
  timestamp: Date;
}

export async function createMessage(input: CreateMessageInput) {
  const message = await prisma.message.create({
    data: {
      contactId: input.contactId,
      direction: input.direction,
      subject: input.subject,
      body: input.body,
      timestamp: input.timestamp,
    },
  });

  // Check for reply tracking
  if (input.direction === 'inbound') {
    await checkAndUpdateReplyStatus(input.contactId, input.timestamp);
  }

  return message;
}

async function checkAndUpdateReplyStatus(contactId: string, timestamp: Date) {
  const outreachState = await prisma.outreachState.findUnique({
    where: { contactId },
  });

  if (
    outreachState &&
    (outreachState.octopusStatus === 'added_to_list' ||
      outreachState.octopusStatus === 'sent') &&
    !outreachState.replied
  ) {
    await prisma.outreachState.update({
      where: { contactId },
      data: {
        replied: true,
        repliedAt: timestamp,
      },
    });
  }
}

export async function getAggregatedMessages(contactId: string): Promise<string> {
  const messages = await prisma.message.findMany({
    where: { contactId },
    orderBy: { timestamp: 'desc' },
    take: config.messageAggregation.lastN,
  });

  // Reverse to get chronological order
  const chronological = messages.reverse();

  const parts = chronological.map((m) => {
    const subject = m.subject ? `Subject: ${m.subject}\n` : '';
    const body = m.body || '';
    return `${subject}${body}`;
  });

  return parts.join('\n\n');
}
