import { prisma } from '../utils/prisma';
import { config } from '../utils/config';

interface EmailOctopusContact {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  tags?: string[];
}

async function addContactToList(contact: EmailOctopusContact): Promise<void> {
  const url = `${config.emailOctopus.baseUrl}/lists/${config.emailOctopus.listId}/contacts`;

  const body = {
    api_key: config.emailOctopus.apiKey,
    email_address: contact.email,
    fields: {
      FirstName: contact.firstName || '',
      LastName: contact.lastName || '',
    },
    tags: contact.tags || [],
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`EmailOctopus API error: ${response.status} - ${error}`);
  }
}

export async function exportContactsToEmailOctopus(contactIds: string[]) {
  const results = {
    exported: 0,
    skipped: 0,
    errors: [] as { contactId: string; error: string }[],
  };

  for (const contactId of contactIds) {
    try {
      // Get contact with outreach state and classification
      const contact = await prisma.contact.findUnique({
        where: { id: contactId },
        include: {
          outreachState: true,
          classifications: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      if (!contact) {
        results.errors.push({ contactId, error: 'Contact not found' });
        continue;
      }

      // Safety check: only export if not_sent
      if (contact.outreachState?.octopusStatus !== 'not_sent') {
        results.skipped++;
        continue;
      }

      // Get classification label for tag
      const label = contact.classifications[0]?.label || 'other';

      // Add to EmailOctopus
      await addContactToList({
        email: contact.email,
        firstName: contact.firstName,
        lastName: contact.lastName,
        tags: [label],
      });

      // Update outreach state
      await prisma.outreachState.update({
        where: { contactId },
        data: { octopusStatus: 'added_to_list' },
      });

      results.exported++;
    } catch (err) {
      results.errors.push({
        contactId,
        error: (err as Error).message,
      });
    }
  }

  return results;
}

// Webhook handler for EmailOctopus status updates
export async function handleEmailOctopusWebhook(payload: {
  email: string;
  event: string;
}) {
  if (payload.event !== 'sent') {
    return { handled: false };
  }

  const contact = await prisma.contact.findUnique({
    where: { email: payload.email.toLowerCase() },
  });

  if (!contact) {
    return { handled: false, reason: 'contact_not_found' };
  }

  await prisma.outreachState.update({
    where: { contactId: contact.id },
    data: { octopusStatus: 'sent' },
  });

  return { handled: true };
}
