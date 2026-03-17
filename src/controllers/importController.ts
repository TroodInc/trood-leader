import { Request, Response } from 'express';
import { parse } from 'csv-parse/sync';
import { upsertContact } from '../services/contactService';
import { createMessage } from '../services/messageService';
import { parseName } from '../utils/helpers';

interface EmailInput {
  email: string;
  name?: string;
  subject?: string;
  body?: string;
  timestamp?: string;
  direction?: 'inbound' | 'outbound';
}

export async function importEmails(req: Request, res: Response) {
  try {
    const emails: EmailInput[] = req.body.emails;

    if (!Array.isArray(emails)) {
      return res.status(400).json({ error: 'emails must be an array' });
    }

    const results = {
      contacts: 0,
      messages: 0,
      errors: [] as string[],
    };

    for (const email of emails) {
      try {
        if (!email.email) {
          results.errors.push('Missing email address');
          continue;
        }

        const { firstName, lastName } = parseName(email.name || '');

        const contact = await upsertContact({
          email: email.email,
          firstName,
          lastName,
          fullName: email.name || null,
          source: 'email',
        });

        results.contacts++;

        if (email.body || email.subject) {
          await createMessage({
            contactId: contact.id,
            direction: email.direction || 'inbound',
            subject: email.subject || null,
            body: email.body || null,
            timestamp: email.timestamp ? new Date(email.timestamp) : new Date(),
          });
          results.messages++;
        }
      } catch (err) {
        results.errors.push(`${email.email}: ${(err as Error).message}`);
      }
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function importLinkedIn(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'CSV file required' });
    }

    const csvContent = req.file.buffer.toString('utf-8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
    });

    const results = {
      contacts: 0,
      errors: [] as string[],
    };

    for (const record of records) {
      try {
        const email = record['Email Address'] || record['email'] || record['Email'];
        const fullName = record['Full Name'] || record['full_name'] || record['Name'] || record['name'];

        if (!email) {
          results.errors.push('Missing email in row');
          continue;
        }

        const { firstName, lastName } = parseName(fullName || '');

        await upsertContact({
          email,
          firstName,
          lastName,
          fullName: fullName || null,
          source: 'linkedin',
        });

        results.contacts++;
      } catch (err) {
        results.errors.push((err as Error).message);
      }
    }

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
