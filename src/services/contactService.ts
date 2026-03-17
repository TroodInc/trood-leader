import { prisma } from '../utils/prisma';
import { Source } from '@prisma/client';
import { extractDomain, normalizeEmail, parseName } from '../utils/helpers';

interface UpsertContactInput {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  source: Source;
}

export async function upsertContact(input: UpsertContactInput) {
  const email = normalizeEmail(input.email);
  const domain = extractDomain(email);

  const existing = await prisma.contact.findUnique({ where: { email } });

  if (existing) {
    return prisma.contact.update({
      where: { email },
      data: {
        firstName: input.firstName ?? existing.firstName,
        lastName: input.lastName ?? existing.lastName,
        fullName: input.fullName ?? existing.fullName,
        domain: domain ?? existing.domain,
      },
    });
  }

  return prisma.contact.create({
    data: {
      email,
      firstName: input.firstName,
      lastName: input.lastName,
      fullName: input.fullName,
      domain,
      source: input.source,
      outreachState: {
        create: {},
      },
    },
  });
}

export async function getContacts(filters: {
  label?: string;
  source?: Source;
  domain?: string;
}) {
  const where: any = {};

  if (filters.source) {
    where.source = filters.source;
  }

  if (filters.domain) {
    where.domain = filters.domain;
  }

  if (filters.label) {
    where.classifications = {
      some: {
        label: filters.label,
      },
    };
  }

  return prisma.contact.findMany({
    where,
    include: {
      classifications: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      outreachState: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getContactById(id: string) {
  return prisma.contact.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { timestamp: 'desc' },
      },
      classifications: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      outreachState: true,
      embeddings: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });
}

export async function getContactMessages(contactId: string) {
  return prisma.message.findMany({
    where: { contactId },
    orderBy: { timestamp: 'asc' },
  });
}
